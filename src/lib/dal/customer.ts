/**
 * Satu-satunya tempat keputusan akses akun pelanggan. Proxy hanya menyaring kasar;
 * setiap halaman, Server Action, dan Route Handler akun wajib lewat sini.
 */
import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { accountsEnabled } from '@/lib/auth/accounts-enabled';
import { hashPassword, passwordProblem, verifyPassword } from '@/lib/auth/password';
import { SESSION_COOKIES } from '@/lib/auth/session';
import { getRepos } from '@/lib/data';
import { ConflictError, StorageDisabledError } from '@/lib/data/errors';
import { normalizePhone } from '@/lib/data/repos/drizzle/accounts';
import type { CustomerExport, Order, OrderSummary, SessionUser, User } from '@/lib/data/repos/types';
import { emailChannel, sendEmail } from '@/lib/email';
import { PAYMENT_WINDOW_MS } from '@/lib/orders/transitions';
import { can, getAdmin } from './admin';

export type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_RESET_SECONDS = 30 * 60;
const ADMIN_RESET_SECONDS = 24 * 60 * 60;
const TOO_MANY = 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.';
const BAD_LOGIN = 'Nomor/email atau sandi salah.';

const fail = (error: string) => ({ ok: false as const, error });

async function repos() {
  if (!accountsEnabled()) throw new StorageDisabledError('Akun belum aktif.');
  return getRepos();
}

/** Kunci batas percobaan yang sama untuk "0812…", "+62 812…", dan huruf besar/kecil email. */
const identity = (value: string) =>
  (value.includes('@') ? null : normalizePhone(value)) ?? value.trim().toLowerCase().slice(0, 200);

async function allowed(bucket: string, key: string, windowSec: number, max: number): Promise<boolean> {
  return (await (await repos()).rateLimit.hit(bucket, key, windowSec, max)).allowed;
}

// Sesi

export const getCustomer = cache(async (): Promise<SessionUser | null> => {
  if (!accountsEnabled()) return null;
  const token = (await cookies()).get(SESSION_COOKIES.customer)?.value;
  if (!token) return null;
  // Sesi diperiksa per permintaan; driver database memakai waktu sekarang.
  await connection();
  return (await repos()).sessions.resolve(token, 'customer');
});

export async function requireCustomer(next = '/akun'): Promise<SessionUser> {
  const customer = await getCustomer();
  if (!customer) redirect(next === '/akun' ? '/akun/masuk' : `/akun/masuk?next=${encodeURIComponent(next)}`);
  return customer;
}

// Daftar dan masuk

export interface RegisterInput {
  name: string;
  phoneWa: string;
  email: string;
  password: string;
  consent: boolean;
}

export async function registerCustomer(input: RegisterInput, ip: string): Promise<Result<{ userId: string }>> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const phoneWa = normalizePhone(input.phoneWa);
  if (name.length < 2 || name.length > 80) return fail('Nama 2 sampai 80 karakter.');
  if (!phoneWa) return fail('Nomor WhatsApp tidak sah. Contoh: 0812xxxxxxxx.');
  if (email && (email.length > 200 || !EMAIL_PATTERN.test(email))) return fail('Email tidak sah.');
  const problem = passwordProblem(input.password);
  if (problem) return fail(problem);
  if (!input.consent) return fail('Centang persetujuan untuk membuat akun.');
  if (!(await allowed('customer-register', ip, 3600, 10))) return fail(TOO_MANY);

  const { users, audit } = await repos();
  try {
    const user = await users.createCustomer({
      name,
      email: email || null,
      phoneWa,
      passwordHash: await hashPassword(input.password),
    });
    await audit.log({ actorId: user.id, action: 'customer.register', entity: 'user', entityId: user.id });
    return { ok: true, userId: user.id };
  } catch (error) {
    if (error instanceof ConflictError) return fail(error.message);
    throw error;
  }
}

export async function authenticateCustomer(
  identifier: string,
  password: string,
  ip: string
): Promise<Result<{ userId: string }>> {
  const key = identity(identifier);
  const byIp = await allowed('customer-login-ip', ip, 300, 20);
  const byAccount = await allowed('customer-login-account', `${ip}|${key}`, 300, 5);
  if (!byIp || !byAccount) return fail(TOO_MANY);

  const { users } = await repos();
  const user = key ? await users.findForLogin('customer', identifier) : null;
  const check = await verifyPassword(password, user?.passwordHash);
  if (!user || !check.ok || user.status !== 'active') return fail(BAD_LOGIN);
  if (check.needsRehash) await users.setPasswordHash(user.id, await hashPassword(password));
  return { ok: true, userId: user.id };
}

export async function startCustomerSession(userId: string, meta: { ipHash?: string; ua?: string }) {
  return (await repos()).sessions.create(userId, 'customer', meta);
}

export async function endCustomerSession(token: string): Promise<void> {
  await (await repos()).sessions.revoke(token);
}

// Lupa dan atur sandi

const resetLink = (origin: string, token: string) => `${origin}/akun/atur-sandi/${token}`;

/**
 * Hasilnya sama entah akunnya ada atau tidak. `deliver` mengirim tautan; pemanggil
 * menjalankannya setelah respons agar lama proses tidak membocorkan keberadaan akun.
 */
export async function requestPasswordReset(
  identifier: string,
  ip: string,
  origin: string
): Promise<Result<{ deliver: () => Promise<void> }>> {
  const key = identity(identifier);
  if (!key) return fail('Isi nomor WhatsApp atau email.');
  const byIp = await allowed('customer-forgot-ip', ip, 3600, 10);
  const byAccount = await allowed('customer-forgot-account', key, 3600, 3);
  if (!byIp || !byAccount) return fail(TOO_MANY);

  const { users } = await repos();
  return {
    ok: true,
    deliver: async () => {
      const channel = emailChannel();
      const user = channel ? await users.findForLogin('customer', identifier) : null;
      if (!user || user.status !== 'active') return;
      // Tanpa alamat email hanya kotak keluar lokal yang bisa menerima.
      const to = user.email ?? (channel === 'outbox' ? user.phoneWa : null);
      if (!to) return;
      const { token } = await users.createPasswordReset(user.id, EMAIL_RESET_SECONDS);
      await sendEmail({
        to,
        subject: 'Atur ulang sandi akun KSS Komputer',
        text: `Buka tautan ini untuk membuat sandi baru (berlaku 30 menit, sekali pakai):\n\n${resetLink(origin, token)}\n\nAbaikan bila Anda tidak memintanya.`,
      });
    },
  };
}

export async function resetPassword(token: string, password: string, ip: string): Promise<Result> {
  const problem = passwordProblem(password);
  if (problem) return fail(problem);
  if (!(await allowed('customer-reset', ip, 3600, 10))) return fail(TOO_MANY);
  const done = await (await repos()).users.consumePasswordReset(token, await hashPassword(password));
  return done ? { ok: true } : fail('Tautan sudah dipakai atau kedaluwarsa. Minta tautan baru.');
}

/** Admin (owner/staff) membuat tautan atur sandi untuk dikirim sendiri lewat WhatsApp. */
export async function createCustomerResetLink(
  identifier: string,
  origin: string
): Promise<Result<{ name: string; phoneWa: string | null; link: string }>> {
  const admin = await getAdmin();
  if (!admin || !can(admin, 'customers.contact')) return fail('Anda tidak berhak membuat tautan ini.');
  const { users, audit } = await repos();
  const user = identifier.trim() ? await users.findForLogin('customer', identifier) : null;
  if (!user || user.status !== 'active') return fail('Akun pelanggan tidak ditemukan.');
  const { token } = await users.createPasswordReset(user.id, ADMIN_RESET_SECONDS, admin.id);
  await audit.log({ actorId: admin.id, action: 'customer.reset-link', entity: 'user', entityId: user.id });
  return { ok: true, name: user.name, phoneWa: user.phoneWa, link: resetLink(origin, token) };
}

// Data milik pelanggan yang sedang masuk

export async function getMyProfile(next = '/akun'): Promise<User> {
  const session = await requireCustomer(next);
  const user = await (await repos()).users.getById(session.id);
  if (!user) redirect('/akun/masuk');
  return user;
}

export async function listMyOrders(next = '/akun/pesanan'): Promise<OrderSummary[]> {
  const session = await requireCustomer(next);
  const { orders } = await repos();
  await orders.expireOverdue(new Date(Date.now() - PAYMENT_WINDOW_MS));
  return orders.listForCustomer(session.id);
}

/** `null` juga untuk pesanan orang lain, sehingga tidak bisa dibedakan dari kode yang tidak ada. */
export async function findOrderOf(customerId: string, code: string): Promise<Order | null> {
  const order = await (await repos()).orders.getByCode(code);
  return order && order.customerId === customerId ? order : null;
}

export async function getMyOrder(code: string): Promise<Order | null> {
  const session = await requireCustomer('/akun/pesanan');
  return findOrderOf(session.id, code);
}

export async function exportMyData(): Promise<Result<{ data: CustomerExport }>> {
  const session = await getCustomer();
  if (!session) return fail('Sesi habis. Masuk lagi.');
  if (!(await allowed('customer-export', session.id, 3600, 10))) return fail(TOO_MANY);
  const data = await (await repos()).users.exportCustomer(session.id);
  return data ? { ok: true, data } : fail('Akun tidak ditemukan.');
}

/** Hapus akun sendiri; sandi diminta lagi supaya sesi yang tertinggal tidak cukup. */
export async function deleteCustomer(customerId: string, password: string): Promise<Result> {
  if (!(await allowed('customer-delete', customerId, 300, 5))) return fail(TOO_MANY);
  const { users } = await repos();
  const user = await users.getById(customerId);
  if (!user || user.kind !== 'customer') return fail('Akun tidak ditemukan.');
  const secret = await users.findForLogin('customer', user.phoneWa ?? user.email ?? '');
  if (!(await verifyPassword(password, secret?.passwordHash)).ok) return fail('Sandi salah.');
  await users.softDelete(user.id, { kind: 'customer', id: user.id });
  return { ok: true };
}
