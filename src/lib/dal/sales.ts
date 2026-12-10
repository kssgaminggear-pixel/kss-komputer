/** Pesanan, verifikasi transfer, dan rekening untuk admin. Sesi dan izin diperiksa di sini. */
import 'server-only';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { accountsEnabled } from '@/lib/auth/accounts-enabled';
import { CONTENT_SCHEMAS } from '@/lib/content/schemas';
import type { BankAccount } from '@/lib/content/types';
import { getRepos } from '@/lib/data';
import { ConflictError, NotFoundError } from '@/lib/data/errors';
import { getStorageStatus } from '@/lib/data/mode';
import type { Actor, Order, OrderStatus, OrderSummary, Page, Payment } from '@/lib/data/repos/types';
import { PAYMENT_WINDOW_MS, adminTransitions } from '@/lib/orders/transitions';
import { can, getAdmin, requireAdmin, type AdminUser, type Permission } from './admin';
import type { Result } from './customer';

const fail = (error: string) => ({ ok: false as const, error });

/** Halaman admin: alihkan bila tanpa izin. */
export async function requireSales(permission: Permission = 'sales.read'): Promise<AdminUser> {
  const user = await requireAdmin();
  if (!can(user, permission)) redirect('/admin');
  await connection();
  return user;
}

/** Server Action: kembalikan alasan, jangan alihkan. */
export async function act(permission: Permission, task: (actor: Actor) => Promise<void>): Promise<Result> {
  const user = await getAdmin();
  if (!user) return fail('Sesi habis. Masuk lagi.');
  if (!can(user, permission)) return fail('Peran akun Anda tidak boleh melakukan ini.');
  if (!getStorageStatus().writable) return fail('Penyimpanan belum aktif.');
  try {
    await task({ kind: 'admin', id: user.id });
    return { ok: true };
  } catch (error) {
    if (error instanceof ConflictError || error instanceof NotFoundError) return fail(error.message);
    throw error;
  }
}

async function expireOverdue() {
  await (await getRepos()).orders.expireOverdue(new Date(Date.now() - PAYMENT_WINDOW_MS));
}

export const salesStored = (): boolean => getStorageStatus().mode !== 'off';

export interface AdminOrderRow extends OrderSummary {
  customerName: string;
}

async function customerName(id: string | null): Promise<string> {
  const user = id ? await (await getRepos()).users.getById(id) : null;
  return user?.name ?? 'Akun dihapus';
}

export async function listOrdersForAdmin(status?: OrderStatus, page = 1, code?: string): Promise<Page<AdminOrderRow>> {
  await requireSales();
  await expireOverdue();
  const result = await (await getRepos()).orders.listAdmin({ status, page, pageSize: 30, code: code?.slice(0, 40) });
  const items = await Promise.all(
    result.items.map(async (row) => ({ ...row, customerName: await customerName(row.customerId) }))
  );
  return { ...result, items };
}

export interface AdminOrderDetail {
  order: Order;
  payments: (Payment & { hasProof: boolean })[];
  customer: { name: string; phoneWa: string | null; email: string | null };
  /** Teknisi dan peran baca hanya melihat nama dan 4 digit akhir. */
  canContact: boolean;
  canWrite: boolean;
  canVerify: boolean;
  next: OrderStatus[];
}

const lastFour = (phone: string | null | undefined) => (phone ? `••••${phone.slice(-4)}` : null);

export async function getOrderForAdmin(code: string): Promise<AdminOrderDetail | null> {
  const user = await requireSales();
  await expireOverdue();
  const { orders, payments, users } = await getRepos();
  const order = await orders.getByCode(code);
  if (!order) return null;
  const account = order.customerId ? await users.getById(order.customerId) : null;
  const canContact = can(user, 'customers.contact');
  const canWrite = can(user, 'sales.write');
  return {
    order: canContact
      ? order
      : {
          ...order,
          address: order.address && { recipient: order.address.recipient, phoneWa: lastFour(order.address.phoneWa) ?? '' },
          notes: null,
        },
    payments: await payments.listForOrder(order.code),
    customer: {
      name: account?.name ?? 'Akun dihapus',
      phoneWa: canContact ? (account?.phoneWa ?? null) : lastFour(account?.phoneWa),
      email: canContact ? (account?.email ?? null) : null,
    },
    canContact,
    canWrite,
    canVerify: can(user, 'payments.verify'),
    next: canWrite ? adminTransitions(order.status, order.fulfillment) : [],
  };
}

export const moveOrderAsAdmin = (code: string, to: string, note: string) =>
  act('sales.write', async (actor) => {
    const { orders } = await getRepos();
    const order = await orders.getByCode(code);
    if (!order) throw new NotFoundError('Pesanan tidak ditemukan.');
    const target = adminTransitions(order.status, order.fulfillment).find((status) => status === to);
    if (!target) throw new ConflictError('Perubahan status ini tidak diizinkan.');
    await orders.transition(code, target, actor, note.trim().slice(0, 300) || undefined);
  });

export const setShippingFeeAsAdmin = (code: string, fee: string) =>
  act('sales.write', async (actor) => {
    const digits = fee.replace(/[.\s]/g, '');
    if (!/^\d{1,8}$/.test(digits)) throw new ConflictError('Ongkir berupa angka rupiah.');
    await (await getRepos()).orders.setShippingFee(code, Number(digits), actor);
  });

export const addOrderNoteAsAdmin = (code: string, note: string) =>
  act('sales.write', async (actor) => {
    const text = note.trim().slice(0, 500);
    if (!text) throw new ConflictError('Catatan masih kosong.');
    await (await getRepos()).orders.addNote(code, text, actor);
  });

export interface ReviewItem {
  payment: Payment;
  order: Order;
  customerName: string;
}

export async function listPaymentsToReview(): Promise<{ items: ReviewItem[]; canVerify: boolean }> {
  const user = await requireSales();
  const { payments, orders } = await getRepos();
  const items = await Promise.all(
    (await payments.listPendingReview()).map(async ({ id }) => {
      const payment = (await payments.get(id))!;
      const order = (await orders.getByCode(payment.orderCode))!;
      return { payment, order, customerName: await customerName(order.customerId) };
    })
  );
  return { items, canVerify: can(user, 'payments.verify') };
}

export const verifyTransfer = (paymentId: string, approve: boolean, reason: string) =>
  act('payments.verify', async (actor) => {
    const { payments } = await getRepos();
    const payment = await payments.get(paymentId);
    if (!payment || payment.provider !== 'manual' || payment.status !== 'review') {
      throw new ConflictError('Pembayaran ini sudah tidak menunggu pemeriksaan.');
    }
    const note = reason.trim().slice(0, 300);
    if (!approve && !note) throw new ConflictError('Tulis alasan penolakan untuk pelanggan.');
    await payments.settle(paymentId, approve ? 'paid' : 'failed', actor, approve ? undefined : note);
  });

// Rekening transfer

export async function getBankSettings(): Promise<{ bank: BankAccount | null; stored: boolean; checkoutOn: boolean }> {
  await requireSales('settings.payment');
  const bank = (await (await getRepos()).content.get('payment.bank')) ?? null;
  return { bank, stored: salesStored(), checkoutOn: accountsEnabled() };
}

/** `null` mematikan transfer manual. */
export const saveBankAccount = (value: unknown) =>
  act('settings.payment', async (actor) => {
    const parsed = CONTENT_SCHEMAS['payment.bank'].safeParse(value);
    if (!parsed.success) throw new ConflictError(parsed.error.issues[0].message);
    const { content } = await getRepos();
    await content.saveDraft('payment.bank', parsed.data, actor);
    await content.publish('payment.bank', actor);
  });

/** Bukti bayar: hanya pemilik pesanan atau admin yang boleh memverifikasi. */
export async function readProofForAdmin(paymentId: string) {
  const user = await getAdmin();
  if (!user || !can(user, 'payments.verify') || !salesStored()) return null;
  return (await getRepos()).payments.getProof(paymentId);
}
