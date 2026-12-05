/**
 * Akses invoice untuk pelanggan, admin, dan tautan publik. Kepemilikan dan izin diperiksa
 * di sini; tampilan hanya menerima `InvoiceView`.
 */
import 'server-only';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { CONTENT_SCHEMAS } from '@/lib/content/schemas';
import type { InvoiceSettings } from '@/lib/content/types';
import { getRepos } from '@/lib/data';
import { ConflictError, NotFoundError } from '@/lib/data/errors';
import type { Invoice, InvoiceSummary, Page } from '@/lib/data/repos/types';
import { numberFromSlug } from '@/lib/invoices/numbering';
import { toInvoiceView, type InvoiceView } from '@/lib/invoices/view';
import { can, requireAdmin } from './admin';
import { findOrderOf, type Result } from './customer';
import { act, requireSales, salesStored } from './sales';

const NOT_ISSUABLE = ['cancelled', 'expired', 'refunded', 'awaiting_shipping_quote'];

// Pelanggan

/** `customerId` dari sesi. Pesanan orang lain sama dengan tidak ada. */
export async function customerInvoice(customerId: string, orderCode: string): Promise<InvoiceView | null> {
  const order = await findOrderOf(customerId, orderCode);
  if (!order) return null;
  const invoice = await (await getRepos()).invoices.getByOrderCode(order.code);
  return invoice && toInvoiceView(invoice);
}

// Tautan publik: pemegang token boleh membaca, tidak lebih.

const TOKEN = /^[A-Za-z0-9_-]{22}$/;

export async function publicInvoice(token: string): Promise<InvoiceView | null> {
  if (!salesStored() || !TOKEN.test(token)) return null;
  // Dibaca per permintaan agar pencabutan langsung berlaku.
  await connection();
  const invoice = await (await getRepos()).invoices.getByPublicToken(token);
  return invoice && toInvoiceView(invoice);
}

// Admin

export async function listInvoicesForAdmin(status?: Invoice['status'], page = 1): Promise<Page<InvoiceSummary>> {
  await requireSales();
  return (await getRepos()).invoices.listAdmin({ status, page, pageSize: 30 });
}

export interface AdminInvoice {
  invoice: InvoiceView;
  voidReason: string | null;
  hasPublicLink: boolean;
  /** Nomor WA pembeli (format 62), hanya untuk peran yang boleh menghubungi. */
  buyerPhone: string | null;
  canWrite: boolean;
  canVoid: boolean;
}

export async function getInvoiceForAdmin(slug: string): Promise<AdminInvoice | null> {
  const user = await requireSales();
  const number = numberFromSlug(slug);
  if (!number) return null;
  const { invoices, orders, users } = await getRepos();
  const found = await invoices.getByNumber(number);
  if (!found) return null;
  const view = toInvoiceView(found);
  const canContact = can(user, 'customers.contact');
  const customerId = canContact ? (await orders.getByCode(view.orderCode))?.customerId : null;
  const buyer = customerId ? await users.getById(customerId) : null;
  return {
    invoice: canContact ? view : { ...view, buyer: { name: view.buyer.name, address: '' } },
    voidReason: found.voidReason,
    hasPublicLink: found.hasPublicLink,
    buyerPhone: buyer?.phoneWa ?? null,
    canWrite: can(user, 'sales.write'),
    canVoid: can(user, 'payments.verify'),
  };
}

/** Untuk panel di detail pesanan. */
export async function invoiceForAdminOrder(orderCode: string): Promise<{ number: string | null; canIssue: boolean }> {
  const user = await requireSales();
  const { invoices, orders } = await getRepos();
  const invoice = await invoices.getByOrderCode(orderCode);
  if (invoice) return { number: invoice.number, canIssue: false };
  const order = await orders.getByCode(orderCode);
  return { number: null, canIssue: Boolean(order) && !NOT_ISSUABLE.includes(order!.status) && can(user, 'sales.write') };
}

/** Terbit manual, untuk pesanan yang belum punya invoice. Idempoten. */
export const issueInvoiceAsAdmin = (orderCode: string) =>
  act('sales.write', async (actor) => {
    await (await getRepos()).invoices.issueForOrder(orderCode, actor);
  });

/** Token hanya dikembalikan sekali ini; yang lama langsung tidak berlaku. */
export async function createInvoiceLink(number: string): Promise<Result<{ token: string }>> {
  let token = '';
  const result = await act('sales.write', async (actor) => {
    token = (await (await getRepos()).invoices.createPublicLink(number, actor)).token;
  });
  return result.ok ? { ok: true, token } : result;
}

export const revokeInvoiceLink = (number: string) =>
  act('sales.write', async (actor) => {
    await (await getRepos()).invoices.revokePublicLink(number, actor);
  });

export const voidInvoiceAsAdmin = (number: string, reason: string) =>
  act('payments.verify', async (actor) => {
    const text = reason.trim().slice(0, 300);
    if (!text) throw new ConflictError('Alasan pembatalan wajib diisi.');
    const { invoices } = await getRepos();
    if (!(await invoices.getByNumber(number))) throw new NotFoundError('Invoice tidak ditemukan.');
    await invoices.void(number, text, actor);
  });

// Pengaturan

export async function getInvoiceSettings(): Promise<InvoiceSettings> {
  const user = await requireAdmin();
  if (!can(user, 'settings.payment')) redirect('/admin');
  await connection();
  return (await getRepos()).content.get('invoice.settings');
}

export const saveInvoiceSettings = (value: unknown) =>
  act('settings.payment', async (actor) => {
    const parsed = CONTENT_SCHEMAS['invoice.settings'].safeParse(value);
    if (!parsed.success) throw new ConflictError(parsed.error.issues[0].message);
    const { content } = await getRepos();
    await content.saveDraft('invoice.settings', parsed.data, actor);
    await content.publish('invoice.settings', actor);
  });

/** Dipakai route pemeriksa status tautan; hanya menjawab ada atau tidak. */
export async function invoiceLinkExists(token: string): Promise<boolean> {
  if (!salesStored() || !TOKEN.test(token)) return false;
  await connection();
  const { invoices } = await getRepos();
  return (await invoices.getByPublicToken(token)) !== null;
}
