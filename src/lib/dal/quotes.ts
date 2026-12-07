/**
 * Penawaran: kerja admin (buat, kirim, cabut) dan tautan publik `/penawaran/[code]` untuk melihat,
 * menyetujui (jadi pesanan), atau menolak. Izin dan sesi diperiksa di sini; harga katalog dihitung
 * ulang di server, dan daftar komponen rakitan custom tidak pernah membawa harga satuan.
 */
import 'server-only';
import { connection } from 'next/server';
import { accountsEnabled } from '@/lib/auth/accounts-enabled';
import { getContent } from '@/lib/content/get';
import { fillWa } from '@/lib/content/wa';
import { listPackages, listServices } from '@/lib/catalog/live';
import { getRepos } from '@/lib/data';
import { ConflictError, NotFoundError } from '@/lib/data/errors';
import { normalizePhone } from '@/lib/data/repos/drizzle/accounts';
import type { Actor, Order, Page, PublicQuote, Quote, QuoteItem, QuoteStatus, QuoteSummary } from '@/lib/data/repos/types';
import { isQuoteListing } from '@/lib/marketplace/display';
import { getMarketplaceProducts } from '@/lib/marketplace/server';
import { priceCart } from '@/lib/orders/pricing';
import { cleanComponents, OPEN_STATUSES } from '@/lib/quotes/rules';
import { parseRupiah, quoteFormSchema, type RawQuoteItem } from '@/lib/quotes/form';
import { can } from './admin';
import { getCustomer, type Result } from './customer';
import { act, requireSales, salesStored } from './sales';

const fail = (error: string) => ({ ok: false as const, error });
const TOO_MANY = 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.';
export const QUOTE_CODE = /^PNW-[0-9A-Z]{4}-[0-9A-Z]{4}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Penawaran online hidup begitu penyimpanan aktif; mode `off` menjadikan semua tautan 404. */
export const quotesEnabled = (): boolean => salesStored();

export const quotePath = (code: string): string => `/penawaran/${code}`;

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

async function allowed(bucket: string, key: string, windowSec: number, max: number): Promise<boolean> {
  return (await (await getRepos()).rateLimit.hit(bucket, key, windowSec, max)).allowed;
}

// Publik

export interface PublicQuoteView {
  quote: PublicQuote;
  /** Akun pelanggan wajib untuk menyetujui. */
  needsLogin: boolean;
  signedIn: boolean;
  /** Penawaran untuk akun tertentu dan yang masuk bukan akun itu. */
  wrongAccount: boolean;
  open: boolean;
}

/** Hanya menjawab ada atau tidak; dipakai Proxy untuk memberi status 404. */
export async function quoteLinkExists(codeInput: string): Promise<boolean> {
  const code = codeInput.toUpperCase();
  if (!quotesEnabled() || !QUOTE_CODE.test(code)) return false;
  await connection();
  return (await (await getRepos()).quotes.getPublic(code)) !== null;
}

/** Membuka tautan menandai penawaran "dilihat". `null` bila tidak ada, draft, atau dicabut. */
export async function viewPublicQuote(codeInput: string): Promise<PublicQuoteView | null> {
  const code = codeInput.toUpperCase();
  if (!quotesEnabled() || !QUOTE_CODE.test(code)) return null;
  await connection();
  const { quotes } = await getRepos();
  const found = await quotes.getPublic(code);
  if (!found) return null;
  if (found.status === 'sent') await quotes.markViewed(code);
  const quote = found.status === 'sent' ? { ...found, status: 'viewed' as const } : found;
  const customer = await getCustomer();
  const owner = (await quotes.getByCode(code))?.customerId ?? null;
  return {
    quote,
    needsLogin: accountsEnabled(),
    signedIn: Boolean(customer),
    wrongAccount: Boolean(owner && customer && owner !== customer.id),
    open: OPEN_STATUSES.includes(quote.status),
  };
}

export interface DecisionMeta {
  ip: string;
}

/** Setujui: jadi pesanan `source: quote`. Idempoten; butuh akun pelanggan bila akun aktif. */
export async function acceptPublicQuote(codeInput: string, { ip }: DecisionMeta): Promise<Result<{ orderCode: string; signedIn: boolean }>> {
  const code = codeInput.toUpperCase();
  if (!quotesEnabled() || !QUOTE_CODE.test(code)) return fail('Penawaran tidak ditemukan.');
  if (!(await allowed('quote-act-ip', ip, 3600, 30)) || !(await allowed('quote-act-code', code, 3600, 10))) return fail(TOO_MANY);
  const customer = await getCustomer();
  if (accountsEnabled() && !customer) return fail('Masuk ke akun pelanggan dulu untuk menyetujui penawaran.');
  const { quotes } = await getRepos();
  const found = await quotes.getByCode(code);
  if (!found || found.status === 'draft' || found.status === 'cancelled') return fail('Penawaran tidak ditemukan.');
  if (found.customerId && customer && found.customerId !== customer.id) {
    return fail('Penawaran ini dibuat untuk akun lain. Masuk dengan akun yang sesuai.');
  }
  const actor: Actor = customer ? { kind: 'customer', id: customer.id } : { kind: 'system', id: 'quote-web' };
  try {
    const order: Order = await quotes.accept(code, actor, { customerId: customer?.id ?? found.customerId });
    return { ok: true, orderCode: order.code, signedIn: Boolean(customer) };
  } catch (error) {
    if (error instanceof ConflictError || error instanceof NotFoundError) return fail(error.message);
    throw error;
  }
}

export async function rejectPublicQuote(codeInput: string, { ip }: DecisionMeta): Promise<Result> {
  const code = codeInput.toUpperCase();
  if (!quotesEnabled() || !QUOTE_CODE.test(code)) return fail('Penawaran tidak ditemukan.');
  if (!(await allowed('quote-act-ip', ip, 3600, 30)) || !(await allowed('quote-act-code', code, 3600, 10))) return fail(TOO_MANY);
  const customer = await getCustomer();
  const actor: Actor = customer ? { kind: 'customer', id: customer.id } : { kind: 'system', id: 'quote-web' };
  try {
    await (await getRepos()).quotes.reject(code, actor);
    return { ok: true };
  } catch (error) {
    if (error instanceof ConflictError || error instanceof NotFoundError) return fail(error.message);
    throw error;
  }
}

// Admin

export async function listQuotesForAdmin(status?: QuoteStatus, page = 1): Promise<Page<QuoteSummary>> {
  await requireSales();
  return (await getRepos()).quotes.listAdmin({ status, page, pageSize: 30 });
}

export interface AdminQuoteDetail {
  quote: Quote;
  /** Nomor lengkap hanya untuk owner/staf (`customers.contact`). */
  phoneWa: string | null;
  link: string;
  /** Tautan WhatsApp berisi templat `site.wa.quoteSend`; hanya untuk peran yang boleh menghubungi. */
  waUrl: string | null;
  canWrite: boolean;
  linkedAccount: boolean;
}

const dateId = (date: Date) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(date);

export async function getQuoteForAdmin(code: string, origin: string): Promise<AdminQuoteDetail | null> {
  const user = await requireSales();
  const { quotes } = await getRepos();
  const found = await quotes.getByCode(code);
  if (!found) return null;
  const { customerId, ...quote } = found;
  const phoneWa = can(user, 'customers.contact') ? await quotes.phoneOf(code) : null;
  const link = `${origin}${quotePath(code)}`;
  const wa = await getContent('site.wa');
  return {
    quote,
    phoneWa,
    link,
    waUrl:
      phoneWa && quote.status !== 'draft' && quote.status !== 'cancelled'
        ? `https://wa.me/${phoneWa}?text=${encodeURIComponent(
            fillWa(wa.quoteSend, { nama: firstName(quote.customerName), tautan: link, berlaku: dateId(quote.validUntil) })
          )}`
        : null,
    canWrite: can(user, 'sales.write'),
    linkedAccount: Boolean(customerId),
  };
}

export interface QuoteFormOptions {
  packages: { id: string; name: string; priceIdr: number }[];
  products: { id: string; name: string; priceIdr: number }[];
  services: { id: string; name: string; priceIdr: number }[];
  canLink: boolean;
}

/** Katalog untuk formulir. Hanya nama dan harga jual (paket = total), tanpa harga part. */
export async function getQuoteFormOptions(): Promise<QuoteFormOptions> {
  const user = await requireSales('sales.write');
  const [packages, services] = await Promise.all([listPackages(), listServices()]);
  return {
    packages: packages.filter((p) => p.totalBundlePrice > 0).map((p) => ({ id: p.slug, name: p.name, priceIdr: p.totalBundlePrice })),
    services: services.filter((s) => s.price).map((s) => ({ id: s.slug, name: s.title, priceIdr: s.price ?? 0 })),
    products: getMarketplaceProducts()
      .filter((p) => p.stock === 'ready' && p.priceIdr > 0 && !isQuoteListing(p.name))
      .map((p) => ({ id: p.id, name: p.name, priceIdr: p.priceIdr })),
    canLink: can(user, 'customers.contact'),
  };
}

async function buildItems(raw: RawQuoteItem[]): Promise<QuoteItem[]> {
  const items: QuoteItem[] = [];
  for (const row of raw) {
    if (row.type === 'custom' || row.type === 'lain') {
      const price = parseRupiah(row.price);
      if (price === null) throw new ConflictError(`Harga "${row.name}" berupa angka rupiah lebih dari 0.`);
      if (row.type === 'custom') {
        let components: string[];
        try {
          components = cleanComponents(row.components);
        } catch (error) {
          throw new ConflictError((error as Error).message);
        }
        items.push({ kind: 'paket', refId: null, name: row.name, qty: 1, priceIdr: price, components });
      } else {
        items.push({ kind: 'lain', refId: null, name: row.name, qty: row.qty, priceIdr: price });
      }
      continue;
    }
    const kind = row.type;
    const { lines, issues } = await priceCart([{ kind, id: row.id, qty: row.qty }]);
    if (issues.length > 0 || lines.length === 0) throw new ConflictError(issues[0]?.reason ?? 'Barang tidak ditemukan.');
    const [line] = lines;
    items.push({ kind, refId: row.id, name: line.name, image: line.image ?? null, qty: line.qty, priceIdr: line.unitPriceIdr });
  }
  return items;
}

/** Penawaran baru selalu draft. Mengembalikan kode untuk dibuka admin. */
export async function createQuoteAsAdmin(input: unknown): Promise<Result<{ code: string }>> {
  let code = '';
  const result = await act('sales.write', async (actor) => {
    const parsed = quoteFormSchema.safeParse(input);
    if (!parsed.success) throw new ConflictError(parsed.error.issues[0].message);
    const form = parsed.data;
    const phone = form.phoneWa ? normalizePhone(form.phoneWa) : null;
    if (form.phoneWa && !phone) throw new ConflictError('Nomor WhatsApp tidak sah. Contoh: 0812xxxxxxxx.');
    const { quotes, users } = await getRepos();
    // Akun tidak memverifikasi nomor; menautkan hanya atas pilihan admin yang yakin nomornya milik pemilik akun.
    const account = form.linkAccount && phone ? await users.findForLogin('customer', phone) : null;
    const created = await quotes.create(
      {
        customerId: account?.status === 'active' ? account.id : null,
        customerName: form.customerName,
        phoneWa: phone,
        items: await buildItems(form.items),
        validUntil: new Date(Date.now() + form.validDays * DAY_MS),
        notes: form.notes || null,
      },
      actor
    );
    code = created.code;
  });
  return result.ok ? { ok: true, code } : result;
}

export const markQuoteSentAsAdmin = (code: string) =>
  act('sales.write', async (actor) => {
    await (await getRepos()).quotes.markSent(code, actor);
  });

export const cancelQuoteAsAdmin = (code: string) =>
  act('sales.write', async (actor) => {
    await (await getRepos()).quotes.cancel(code, actor);
  });
