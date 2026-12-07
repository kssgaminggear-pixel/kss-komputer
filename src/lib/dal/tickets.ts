/**
 * Tiket servis: lacak publik, booking dari web, kerja admin/teknisi, dan tampilan akun pelanggan.
 * Izin dan sesi diperiksa di sini; teknisi tidak pernah menerima nomor lengkap atau email pelanggan.
 */
import 'server-only';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getCustomer, requireCustomer, type Result } from '@/lib/dal/customer';
import { getRepos } from '@/lib/data';
import { ConflictError, NotFoundError, StorageDisabledError } from '@/lib/data/errors';
import { getStorageStatus } from '@/lib/data/mode';
import { normalizePhone } from '@/lib/data/repos/drizzle/accounts';
import type {
  Actor,
  CustomerTicket,
  Page,
  PublicTicketStatus,
  ServiceTicket,
  TicketNote,
  TicketSummary,
  User,
} from '@/lib/data/repos/types';
import { SERVICE_CANCELLED_STAGE, SERVICE_STAGES } from '@/lib/constants';
import { ticketWhatsAppUrl } from '@/lib/service-notify';
import { can, getAdmin, requireAdmin, type AdminUser, type Permission } from './admin';

const fail = (error: string) => ({ ok: false as const, error });

const BAD_LOOKUP = 'Kode servis atau 4 digit akhir nomor WhatsApp tidak cocok.';
const TOO_MANY = 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.';
const CODE_PATTERN = /^SRV-[0-9A-Z]{4}-[0-9A-Z]{4}$/;

/** Pelacakan online hidup begitu penyimpanan aktif; mode `off` jujur mengarahkan ke WhatsApp. */
export const ticketsEnabled = (): boolean => getStorageStatus().mode !== 'off';

async function allowed(bucket: string, key: string, windowSec: number, max: number): Promise<boolean> {
  return (await (await getRepos()).rateLimit.hit(bucket, key, windowSec, max)).allowed;
}

// Publik

/** Hasil sama untuk kode salah, 4 digit salah, dan format ngawur; percobaan dibatasi per IP dan per kode. */
export async function lookupTicket(codeInput: string, last4Input: string, ip: string): Promise<Result<{ status: PublicTicketStatus }>> {
  if (!ticketsEnabled()) return fail('Pelacakan online belum aktif.');
  const code = codeInput.trim().toUpperCase().slice(0, 20);
  const last4 = last4Input.trim();
  const byIp = await allowed('ticket-lookup-ip', ip, 600, 20);
  const byCode = await allowed('ticket-lookup-code', code || '-', 900, 5);
  if (!byIp || !byCode) return fail(TOO_MANY);
  if (!CODE_PATTERN.test(code) || !/^\d{4}$/.test(last4)) return fail(BAD_LOOKUP);
  const status = await (await getRepos()).tickets.lookupPublic(code, last4);
  return status ? { ok: true, status } : fail(BAD_LOOKUP);
}

export interface BookingInput {
  name: string;
  phoneWa: string;
  device: string;
  complaint: string;
  service?: string;
}

/** Booking dari halaman jasa. Gagal dengan tenang bila penyimpanan mati; pemanggil tetap membuka WhatsApp. */
export async function createBookingTicket(input: BookingInput, ip: string): Promise<Result<{ code: string; last4: string }>> {
  if (!ticketsEnabled()) return fail('Penyimpanan belum aktif.');
  const name = input.name.trim();
  const complaint = input.complaint.trim();
  const phone = normalizePhone(input.phoneWa);
  if (name.length < 2 || name.length > 80) return fail('Nama 2 sampai 80 karakter.');
  if (!phone) return fail('Nomor WhatsApp tidak sah. Contoh: 0812xxxxxxxx.');
  if (complaint.length < 5 || complaint.length > 1000) return fail('Keluhan 5 sampai 1000 karakter.');
  if (!(await allowed('booking-ip', ip, 3600, 5))) return fail(TOO_MANY);

  const customer = await getCustomer();
  const device = [input.service?.trim(), input.device.trim()].filter(Boolean).join(' · ').slice(0, 160);
  const actor: Actor = customer ? { kind: 'customer', id: customer.id } : { kind: 'system', id: 'booking-web' };
  try {
    const ticket = await (await getRepos()).tickets.create(
      { customerId: customer?.id ?? null, customerName: name, phoneWa: phone, device, complaint },
      actor
    );
    return { ok: true, code: ticket.code, last4: phone.slice(-4) };
  } catch (error) {
    if (error instanceof StorageDisabledError) return fail(error.message);
    throw error;
  }
}

// Akun pelanggan

export async function listMyTickets(): Promise<CustomerTicket[]> {
  const session = await requireCustomer('/akun/servis');
  return (await getRepos()).tickets.listForCustomer(session.id);
}

// Admin dan teknisi

/** Halaman admin: alihkan bila tanpa izin. */
export async function requireTickets(permission: Permission = 'tickets.read'): Promise<AdminUser> {
  const user = await requireAdmin();
  if (!can(user, permission)) redirect('/admin');
  await connection();
  return user;
}

async function actData<T>(permission: Permission, task: (actor: Actor, user: AdminUser) => Promise<T>): Promise<Result<{ data: T }>> {
  const user = await getAdmin();
  if (!user) return fail('Sesi habis. Masuk lagi.');
  if (!can(user, permission)) return fail('Peran akun Anda tidak boleh melakukan ini.');
  if (!getStorageStatus().writable) return fail('Penyimpanan belum aktif.');
  try {
    return { ok: true, data: await task({ kind: 'admin', id: user.id }, user) };
  } catch (error) {
    if (error instanceof ConflictError || error instanceof NotFoundError || error instanceof StorageDisabledError) {
      return fail(error.message);
    }
    throw error;
  }
}

export async function listTicketsForAdmin(stage?: string, page = 1): Promise<Page<TicketSummary>> {
  await requireTickets();
  return (await getRepos()).tickets.listAdmin({ stage, page, pageSize: 30 });
}

export interface AdminTicketDetail {
  ticket: ServiceTicket;
  /** Hanya owner/staff. Teknisi tidak menerima nomor lengkap. */
  phoneWa: string | null;
  waUrl: string | null;
  canWrite: boolean;
  linkedAccount: boolean;
  nextStages: string[];
}

export async function getTicketForAdmin(code: string): Promise<AdminTicketDetail | null> {
  const user = await requireTickets();
  const { tickets } = await getRepos();
  const found = await tickets.get(code);
  if (!found) return null;
  const { customerId, ...ticket } = found;
  const canContact = can(user, 'customers.contact');
  const phoneWa = canContact ? await tickets.phoneOf(code) : null;
  const last = ticket.events[ticket.events.length - 1];
  const closed = ticket.stage === SERVICE_CANCELLED_STAGE || ticket.stage === SERVICE_STAGES[SERVICE_STAGES.length - 1];
  const after = SERVICE_STAGES.slice(SERVICE_STAGES.indexOf(ticket.stage as (typeof SERVICE_STAGES)[number]) + 1);
  return {
    ticket,
    phoneWa,
    waUrl: phoneWa
      ? ticketWhatsAppUrl({
          phone: phoneWa,
          name: ticket.customerName,
          code: ticket.code,
          stage: ticket.stage,
          publicNote: last?.notePublic,
          labels: await (await getRepos()).content.get('site.labels'),
        })
      : null,
    canWrite: can(user, 'tickets.write'),
    linkedAccount: Boolean(customerId),
    nextStages: closed ? [] : [...after, SERVICE_CANCELLED_STAGE],
  };
}

export interface NewTicketForm {
  name: string;
  phoneWa: string;
  device: string;
  complaint: string;
  estimate: string;
  linkAccount: boolean;
}

export const createTicketAsAdmin = (form: NewTicketForm) =>
  actData('tickets.write', async (actor, user) => {
    const name = form.name.trim();
    const phone = normalizePhone(form.phoneWa);
    const device = form.device.trim();
    const complaint = form.complaint.trim();
    const digits = form.estimate.replace(/[.\s]/g, '');
    if (name.length < 2 || name.length > 80) throw new ConflictError('Nama 2 sampai 80 karakter.');
    if (!phone) throw new ConflictError('Nomor WhatsApp tidak sah. Contoh: 0812xxxxxxxx.');
    if (!device || device.length > 160) throw new ConflictError('Isi perangkat (maksimal 160 karakter).');
    if (complaint.length < 3 || complaint.length > 1000) throw new ConflictError('Keluhan 3 sampai 1000 karakter.');
    if (digits && !/^\d{1,9}$/.test(digits)) throw new ConflictError('Estimasi berupa angka rupiah.');
    const { tickets, users } = await getRepos();
    // Akun tidak memverifikasi nomor, jadi menautkan hanya atas pilihan admin yang sudah memastikan pemiliknya.
    const account = form.linkAccount && can(user, 'customers.contact') ? await users.findForLogin('customer', phone) : null;
    const created = await tickets.create(
      { customerId: account?.status === 'active' ? account.id : null, customerName: name, phoneWa: phone, device, complaint, estimateIdr: digits ? Number(digits) : null },
      actor
    );
    return { code: created.code };
  });

export const advanceTicketAsAdmin = (code: string, stage: string, note: TicketNote) =>
  actData('tickets.write', async (actor) => {
    await (await getRepos()).tickets.advance(code, stage, actor, note);
  });

export const addTicketNoteAsAdmin = (code: string, note: TicketNote) =>
  actData('tickets.write', async (actor) => {
    await (await getRepos()).tickets.addNote(code, note, actor);
  });

export interface AdminCustomerRow {
  id: string;
  name: string;
  /** Nomor lengkap hanya untuk owner/staff; peran lain melihat 4 digit akhir. */
  phone: string | null;
  email: string | null;
  createdAt: Date;
}

export async function listCustomersForAdmin(q: string, page = 1): Promise<Page<AdminCustomerRow>> {
  const user = await requireAdmin();
  if (!can(user, 'customers.read')) redirect('/admin');
  await connection();
  const canContact = can(user, 'customers.contact');
  const result = await (await getRepos()).users.listCustomers({ q, page, pageSize: 30 });
  const row = ({ id, name, phoneWa, email, createdAt }: User): AdminCustomerRow => ({
    id,
    name,
    phone: phoneWa ? (canContact ? phoneWa : `••••${phoneWa.slice(-4)}`) : null,
    email: canContact ? email : null,
    createdAt,
  });
  return { ...result, items: result.items.map(row) };
}
