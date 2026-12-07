import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// Di luar Next tidak ada permintaan: cookie sesi diatur lewat variabel ini.
let adminToken: string | undefined;
let customerToken: string | undefined;
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => {
      if (name.includes('admin')) return adminToken ? { value: adminToken } : undefined;
      return customerToken ? { value: customerToken } : undefined;
    },
  }),
  headers: async () => new Headers(),
  draftMode: async () => ({ isEnabled: false }),
}));
vi.mock('next/server', async (original) => ({ ...(await original<typeof import('next/server')>()), connection: async () => {} }));
vi.mock('next/cache', () => ({ cacheTag: () => {}, cacheLife: () => {}, refresh: () => {} }));

import { listPackages } from '@/lib/catalog/live';
import {
  acceptPublicQuote,
  cancelQuoteAsAdmin,
  createQuoteAsAdmin,
  getQuoteForAdmin,
  listQuotesForAdmin,
  markQuoteSentAsAdmin,
  quoteLinkExists,
  rejectPublicQuote,
  viewPublicQuote,
} from '@/lib/dal/quotes';
import { getRepos } from '@/lib/data';
import { registerCustomer } from '@/lib/dal/customer';
import { getMarketplaceProducts } from '@/lib/marketplace/server';
import { looksLikePrice, cleanComponents, effectiveQuoteStatus } from '@/lib/quotes/rules';

const base = { customerName: 'Budi Santoso', phoneWa: '081277776666', linkAccount: false, validDays: 7, notes: '' };
const custom = { type: 'custom' as const, name: 'Rakitan kantor', price: '7.500.000', components: ['Ryzen 5 7600', 'RAM 16GB DDR5 6000MHz', 'SSD 1TB NVMe', '4K monitor'] };

let staffToken: string;
let techToken: string;

async function adminSession(role: 'staff' | 'technician', email: string) {
  const { users, sessions } = await getRepos();
  const user = await users.createAdmin({ name: `Uji ${role}`, email, passwordHash: 'x', role }, { kind: 'system', id: 'uji' });
  return (await sessions.create(user.id, 'admin', {})).token;
}

async function created(items: unknown[] = [custom], extra: Record<string, unknown> = {}) {
  adminToken = staffToken;
  const result = await createQuoteAsAdmin({ ...base, items, ...extra });
  if (!result.ok) throw new Error(result.error);
  return result.code;
}

beforeAll(async () => {
  staffToken = await adminSession('staff', 'staf-pnw@contoh.test');
  techToken = await adminSession('technician', 'teknisi-pnw@contoh.test');
}, 60_000);

afterAll(() => {
  (globalThis as typeof globalThis & { __kssDb?: unknown }).__kssDb = undefined;
});

describe('aturan penawaran', () => {
  it('menolak teks berbentuk harga pada daftar komponen, menerima spesifikasi', () => {
    for (const bad of ['RAM 16GB Rp 800.000', 'SSD 1TB 650.000', 'VGA 4,5jt', 'CPU 2500rb', 'PSU 750k', 'Harga casing', 'VGA @ 3000000']) {
      expect(looksLikePrice(bad), bad).toBe(true);
    }
    for (const ok of ['Ryzen 5 7600', 'RTX 4060 8GB', 'DDR5 6000MHz 2x16GB', 'Monitor 4K 144Hz', 'SSD NVMe 1TB', 'PSU 750W 80+ Bronze', 'RAM 3.200 MHz']) {
      expect(looksLikePrice(ok), ok).toBe(false);
    }
    expect(() => cleanComponents([])).toThrow();
    expect(() => cleanComponents(['CPU Rp 2.000.000'])).toThrow(/tidak boleh memuat harga/);
    expect(cleanComponents([' Ryzen   5 ', ''])).toEqual(['Ryzen 5']);
  });

  it('kedaluwarsa hanya untuk terkirim dan dilihat', () => {
    const past = new Date(Date.now() - 1000);
    const future = new Date(Date.now() + 60_000);
    expect(effectiveQuoteStatus('sent', past)).toBe('expired');
    expect(effectiveQuoteStatus('viewed', past)).toBe('expired');
    expect(effectiveQuoteStatus('sent', future)).toBe('sent');
    expect(effectiveQuoteStatus('draft', past)).toBe('draft');
    expect(effectiveQuoteStatus('accepted', past)).toBe('accepted');
  });
});

describe('membuat penawaran', () => {
  it('rakitan custom: hanya total dan komponen tanpa harga, selalu draf', async () => {
    const code = await created();
    expect(code).toMatch(/^PNW-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    const detail = await getQuoteForAdmin(code, 'http://localhost:3133');
    expect(detail?.quote.status).toBe('draft');
    expect(detail?.quote.totalIdr).toBe(7_500_000);
    expect(detail?.quote.items[0].components).toHaveLength(4);
    // Komponen hanya teks; satu-satunya harga adalah total baris.
    expect(Object.keys(detail!.quote.items[0]).sort()).toEqual(['components', 'image', 'kind', 'name', 'priceIdr', 'qty', 'refId']);
    expect(detail!.quote.items[0].components!.every((part) => typeof part === 'string')).toBe(true);
    // Draf belum terbuka publik.
    expect(await quoteLinkExists(code)).toBe(false);
  });

  it('menolak harga part, baris kosong, dan harga tidak sah', async () => {
    adminToken = staffToken;
    const bad = async (items: unknown[]) => createQuoteAsAdmin({ ...base, items });
    expect(await bad([{ ...custom, components: ['CPU Ryzen', 'RAM 16GB Rp 800.000'] }])).toMatchObject({ ok: false, error: expect.stringContaining('tidak boleh memuat harga') });
    expect(await bad([{ ...custom, components: [] }])).toMatchObject({ ok: false });
    expect(await bad([{ ...custom, price: 'abc' }])).toMatchObject({ ok: false });
    expect(await bad([{ ...custom, name: 'Rakitan Rp 1.500.000' }])).toMatchObject({ ok: false });
    expect(await bad([])).toMatchObject({ ok: false });
    expect(await createQuoteAsAdmin({ ...base, phoneWa: '12', items: [custom] })).toMatchObject({ ok: false });
  });

  it('paket, produk Toko, dan jasa memakai harga server; harga dari klien diabaikan', async () => {
    const pkg = (await listPackages()).find((item) => item.totalBundlePrice > 0)!;
    const product = getMarketplaceProducts().find((item) => item.stock === 'ready' && item.priceIdr > 0 && !/hubungi|tanya/i.test(item.name))!;
    const code = await created([
      { type: 'paket', id: pkg.slug, qty: 1, price: '1' },
      { type: 'produk', id: product.id, qty: 2 },
      { type: 'lain', name: 'Biaya pasang', price: '150000', qty: 1 },
    ]);
    const detail = await getQuoteForAdmin(code, 'http://localhost:3133');
    const [a, b, c] = detail!.quote.items;
    expect(a).toMatchObject({ kind: 'paket', refId: pkg.slug, priceIdr: pkg.totalBundlePrice });
    expect(b).toMatchObject({ kind: 'produk', priceIdr: product.priceIdr, qty: 2 });
    expect(c).toMatchObject({ kind: 'lain', priceIdr: 150_000 });
    expect(detail!.quote.totalIdr).toBe(pkg.totalBundlePrice + product.priceIdr * 2 + 150_000);
    expect(await createQuoteAsAdmin({ ...base, items: [{ type: 'paket', id: 'tidak-ada', qty: 1 }] })).toMatchObject({ ok: false });
  });

  it('teknisi tidak boleh membuat, mengirim, atau mencabut', async () => {
    const code = await created();
    adminToken = techToken;
    expect(await createQuoteAsAdmin({ ...base, items: [custom] })).toMatchObject({ ok: false, error: expect.stringContaining('Peran') });
    expect(await markQuoteSentAsAdmin(code)).toMatchObject({ ok: false });
    expect(await cancelQuoteAsAdmin(code)).toMatchObject({ ok: false });
    // Teknisi boleh membaca, tapi tanpa nomor lengkap dan tautan WhatsApp.
    const detail = await getQuoteForAdmin(code, 'http://localhost:3133');
    expect(detail?.phoneWa).toBeNull();
    expect(detail?.waUrl).toBeNull();
    expect(JSON.stringify(detail)).not.toContain('81277776666');
  });
});

describe('tautan publik', () => {
  it('terkirim: dilihat, tanpa nomor lengkap, tanpa harga part; dicabut jadi 404', async () => {
    const code = await created();
    adminToken = staffToken;
    expect(await markQuoteSentAsAdmin(code)).toEqual({ ok: true });
    const detail = await getQuoteForAdmin(code, 'http://localhost:3133');
    expect(detail?.phoneWa).toBe('6281277776666');
    expect(detail?.waUrl).toMatch(/^https:\/\/wa\.me\/6281277776666\?text=/);
    expect(decodeURIComponent(detail!.waUrl!)).toContain(`http://localhost:3133/penawaran/${code}`);

    expect(await quoteLinkExists(code)).toBe(true);
    const view = await viewPublicQuote(code);
    expect(view?.quote.status).toBe('viewed');
    const json = JSON.stringify(view);
    expect(json).not.toMatch(/81277776666|phoneWaEnc|customerId|costPrice|orderCode/);
    expect(view?.quote.phoneWaLast4).toBe('6666');
    expect((await getQuoteForAdmin(code, 'x'))?.quote.status).toBe('viewed');

    expect(await cancelQuoteAsAdmin(code)).toEqual({ ok: true });
    expect(await quoteLinkExists(code)).toBe(false);
    expect(await viewPublicQuote(code)).toBeNull();
    expect(await viewPublicQuote('PNW-AAAA-BBBB')).toBeNull();
    expect(await viewPublicQuote('salah')).toBeNull();
  });

  it('kedaluwarsa: status kedaluwarsa, tidak bisa disetujui, masuk filter', async () => {
    const code = await created();
    const { quotes } = await getRepos();
    adminToken = staffToken;
    await markQuoteSentAsAdmin(code);
    // Majukan masa berlaku ke lampau lewat SQL langsung (tidak ada jalur aplikasi untuk ini).
    const { sql } = await import('drizzle-orm');
    const { getDb } = await import('@/lib/data/mode');
    await (await getDb())!.execute(sql`update quotes set valid_until = now() - interval '1 minute' where code = ${code}`);

    expect((await viewPublicQuote(code))?.quote.status).toBe('expired');
    expect((await viewPublicQuote(code))?.open).toBe(false);
    const result = await acceptPublicQuote(code, { ip: 'ip-exp' });
    expect(result).toMatchObject({ ok: false });
    const expired = await listQuotesForAdmin('expired');
    expect(expired.items.map((item) => item.code)).toContain(code);
    expect((await listQuotesForAdmin('sent')).items.map((item) => item.code)).not.toContain(code);
    expect((await quotes.getByCode(code))?.status).toBe('expired');
  });

  it('tolak: berhenti terbuka, tidak bisa disetujui sesudahnya', async () => {
    const code = await created();
    adminToken = staffToken;
    await markQuoteSentAsAdmin(code);
    expect(await rejectPublicQuote(code, { ip: 'ip-rej' })).toEqual({ ok: true });
    expect(await rejectPublicQuote(code, { ip: 'ip-rej' })).toEqual({ ok: true });
    expect((await viewPublicQuote(code))?.quote.status).toBe('rejected');
    expect(await acceptPublicQuote(code, { ip: 'ip-rej' })).toMatchObject({ ok: false });
  });
});

describe('setujui menjadi pesanan', () => {
  it('perlu akun pelanggan; idempoten; satu pesanan source quote tanpa harga part', async () => {
    adminToken = staffToken;
    const code = await created();
    await markQuoteSentAsAdmin(code);

    customerToken = undefined;
    expect(await acceptPublicQuote(code, { ip: 'ip-acc' })).toMatchObject({ ok: false, error: expect.stringContaining('Masuk') });

    const email = `pembeli-pnw@contoh.test`;
    const registered = await registerCustomer({ name: 'Pembeli Uji', phoneWa: '081255554444', email, password: 'kuda-biru-lari-pagi', consent: true }, 'ip-reg');
    if (!registered.ok) throw new Error(registered.error);
    customerToken = (await (await getRepos()).sessions.create(registered.userId, 'customer', {})).token;

    const first = await acceptPublicQuote(code, { ip: 'ip-acc' });
    if (!first.ok) throw new Error(first.error);
    const again = await acceptPublicQuote(code, { ip: 'ip-acc' });
    if (!again.ok) throw new Error(again.error);
    expect(again.orderCode).toBe(first.orderCode);

    const { orders } = await getRepos();
    const order = await orders.getByCode(first.orderCode);
    expect(order).toMatchObject({ source: 'quote', status: 'awaiting_payment', totalIdr: 7_500_000, customerId: registered.userId });
    expect(order!.items).toHaveLength(1);
    expect(JSON.stringify(order!.items)).not.toMatch(/Ryzen|components/);
    expect((await viewPublicQuote(code))?.quote.status).toBe('accepted');
    expect((await getQuoteForAdmin(code, 'x'))?.quote.orderCode).toBe(first.orderCode);
    // Satu penawaran tidak membuat pesanan kedua.
    expect((await orders.listForCustomer(registered.userId)).filter((o) => o.code === first.orderCode)).toHaveLength(1);
    expect((await orders.listForCustomer(registered.userId))).toHaveLength(1);

    adminToken = staffToken;
    expect(await cancelQuoteAsAdmin(code)).toMatchObject({ ok: false });
  });

  it('penawaran tertaut ke akun lain ditolak', async () => {
    adminToken = staffToken;
    const code = await created([custom], { phoneWa: '081255554444', linkAccount: true });
    await markQuoteSentAsAdmin(code);
    const other = await registerCustomer({ name: 'Orang Lain', phoneWa: '081233332222', email: 'lain-pnw@contoh.test', password: 'kuda-biru-lari-pagi', consent: true }, 'ip-reg2');
    if (!other.ok) throw new Error(other.error);
    customerToken = (await (await getRepos()).sessions.create(other.userId, 'customer', {})).token;
    expect((await viewPublicQuote(code))?.wrongAccount).toBe(true);
    expect(await acceptPublicQuote(code, { ip: 'ip-other' })).toMatchObject({ ok: false, error: expect.stringContaining('akun lain') });
  });
});
