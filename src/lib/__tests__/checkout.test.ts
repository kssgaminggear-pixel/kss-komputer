import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import sharp from 'sharp';

// Di luar Next tidak ada cache; fungsi katalog tetap jalan.
vi.mock('next/cache', () => ({ cacheTag: () => {}, cacheLife: () => {} }));

import { registerCustomer } from '@/lib/dal/customer';
import {
  cancelOrder,
  customerOrder,
  paymentMethods,
  paymentOf,
  placeOrder,
  quoteCart,
  simulatePayment,
  startPayment,
  uploadProof,
} from '@/lib/dal/orders';
import { getRepos } from '@/lib/data';
import { isQuoteListing } from '@/lib/marketplace/display';
import { getMarketplaceProducts } from '@/lib/marketplace/server';
import { ORDER_TRANSITIONS, PAYMENT_WINDOW_MS, adminTransitions } from '@/lib/orders/transitions';
import { getEnabledProviders } from '@/lib/payments';
import { getPublicPrebuilts, getPublicServices } from '@/lib/server-catalog';

const bank = { bank: 'Bank Uji', number: '000-000', holder: 'Usaha Uji' };
const admin = { kind: 'admin' as const, id: 'admin-uji' };
const product = getMarketplaceProducts().find((item) => item.stock === 'ready' && item.priceIdr > 100_000 && !isQuoteListing(item.name))!;
const pkg = getPublicPrebuilts()[0];
const productRef = { kind: 'produk', id: product.id, qty: 2 };

let buyer: string;
let other: string;

async function register(phoneWa: string) {
  const result = await registerCustomer(
    { name: 'Pembeli Uji', phoneWa, email: '', password: 'kuda-biru-lari-pagi', consent: true },
    `ip-${phoneWa}`
  );
  if (!result.ok) throw new Error(result.error);
  return result.userId;
}

async function order(lines: unknown[] = [productRef], extra: object = {}) {
  const quote = await quoteCart(lines);
  if (!quote.ok) throw new Error(quote.error);
  const result = await placeOrder(buyer, {
    lines,
    fulfillment: 'pickup',
    expectedTotalIdr: quote.quote.subtotalIdr,
    ...extra,
  });
  if (!result.ok) throw new Error(result.error);
  return result.code;
}

const statusOf = async (code: string) => (await (await getRepos()).orders.getByCode(code))!.status;

beforeAll(async () => {
  buyer = await register('081200000101');
  other = await register('081200000102');
}, 60_000);

afterAll(() => {
  (globalThis as typeof globalThis & { __kssDb?: unknown }).__kssDb = undefined;
  vi.useRealTimers();
});

describe('adaptor pembayaran', () => {
  const ids = (env: Record<string, string>, account = null as typeof bank | null) =>
    getEnabledProviders(account, env).map((provider) => provider.id);

  it('simulator tidak pernah terdaftar di produksi', () => {
    expect(ids({ NODE_ENV: 'development' })).toEqual(['simulator']);
    expect(ids({ NODE_ENV: 'development', VERCEL_ENV: 'production' })).toEqual([]);
    expect(ids({ NODE_ENV: 'production', VERCEL_ENV: 'production', DATABASE_URL: 'x', CUSTOMER_ACCOUNTS: 'on' }, bank)).toEqual(['manual']);
    expect(ids({ NODE_ENV: 'production', DATABASE_URL: 'x', CUSTOMER_ACCOUNTS: 'on' })).toEqual([]);
    expect(ids({ NODE_ENV: 'production', VERCEL_ENV: 'preview', STORAGE_MODE: 'demo' })).toEqual(['simulator']);
  });

  it('mode off tidak punya cara bayar', () => {
    expect(ids({ NODE_ENV: 'production' }, bank)).toEqual([]);
  });

  it('transfer hanya bila rekening diisi', async () => {
    expect((await paymentMethods()).map((method) => method.id)).toEqual(['simulator']);
  });
});

describe('harga dihitung di server', () => {
  it('mengabaikan harga kiriman klien dan memakai data Toko serta total paket', async () => {
    const result = await quoteCart([
      { ...productRef, unitPrice: 1, unitPriceIdr: 1 },
      { kind: 'paket', id: pkg.slug, qty: 1, unitPrice: 1 },
    ]);
    if (!result.ok) throw new Error(result.error);
    expect(result.quote.subtotalIdr).toBe(product.priceIdr * 2 + pkg.totalBundlePrice);
    expect(JSON.stringify(result.quote)).not.toMatch(/costPrice|sellPrice|specs/);
  });

  it('jasa tanpa harga dan barang tak dikenal tidak bisa dibayar online', async () => {
    const free = getPublicServices().find((service) => !service.price)!;
    const lines = [
      { kind: 'jasa', id: free.slug, qty: 1 },
      { kind: 'produk', id: 'tidak-ada', qty: 1 },
    ];
    const result = await quoteCart(lines);
    if (!result.ok) throw new Error(result.error);
    expect(result.quote.lines).toEqual([]);
    expect(result.quote.issues).toHaveLength(2);
    const placed = await placeOrder(buyer, { lines, fulfillment: 'pickup', expectedTotalIdr: 0 });
    expect(placed.ok).toBe(false);
  });

  it('total yang berbeda dikembalikan sebagai perubahan harga tanpa membuat pesanan', async () => {
    const before = (await (await getRepos()).orders.listForCustomer(buyer)).length;
    const result = await placeOrder(buyer, { lines: [productRef], fulfillment: 'pickup', expectedTotalIdr: 1 });
    expect(result).toMatchObject({ ok: false, quote: { subtotalIdr: product.priceIdr * 2 } });
    expect((await (await getRepos()).orders.listForCustomer(buyer)).length).toBe(before);
  });

  it('pengiriman mewajibkan alamat', async () => {
    const result = await placeOrder(buyer, { lines: [productRef], fulfillment: 'delivery', expectedTotalIdr: 0 });
    expect(result.ok).toBe(false);
  });
});

describe('simulator, kepemilikan, dan invoice', () => {
  it('pesanan, bayar simulator, lunas', async () => {
    const code = await order();
    expect(await customerOrder(other, code)).toBeNull();
    expect((await startPayment(other, code, 'simulator')).ok).toBe(false);
    expect((await cancelOrder(other, code)).ok).toBe(false);

    const started = await startPayment(buyer, code, 'simulator');
    if (!started.ok) throw new Error(started.error);
    expect(await paymentOf(other, started.paymentId)).toBeNull();
    expect((await simulatePayment(other, started.paymentId, 'paid')).ok).toBe(false);
    expect((await simulatePayment(buyer, started.paymentId, 'failed')).ok).toBe(true);
    expect(await statusOf(code)).toBe('awaiting_payment');

    const again = await startPayment(buyer, code, 'simulator');
    if (!again.ok) throw new Error(again.error);
    expect((await simulatePayment(buyer, again.paymentId, 'paid')).ok).toBe(true);
    expect(await statusOf(code)).toBe('paid');
    expect((await simulatePayment(buyer, again.paymentId, 'paid')).ok).toBe(false);

    // Titik sambung WP C3: pesanan lunas sudah punya invoice.
    const invoices = await (await getRepos()).invoices.listAdmin({});
    expect(invoices.items.some((invoice) => invoice.status === 'paid')).toBe(true);
  });

  it('pesanan kirim menunggu ongkir, lalu bisa dibayar', async () => {
    const code = await order([productRef], {
      fulfillment: 'delivery',
      address: { recipient: 'Penerima', phoneWa: '081200000103', line: 'Jalan Uji 1', city: 'Jakarta', postalCode: '10000' },
    });
    expect((await startPayment(buyer, code, 'simulator')).ok).toBe(false);
    await (await getRepos()).orders.setShippingFee(code, 25_000, admin);
    expect((await startPayment(buyer, code, 'simulator')).ok).toBe(true);
  });

  it('kedaluwarsa setelah 24 jam tanpa bayar', async () => {
    const code = await order();
    const started = await startPayment(buyer, code, 'simulator');
    if (!started.ok) throw new Error(started.error);
    await (await getRepos()).orders.expireOverdue(new Date(Date.now() + PAYMENT_WINDOW_MS));
    expect(await statusOf(code)).toBe('expired');
    expect((await paymentOf(buyer, started.paymentId))!.payment.status).toBe('expired');
  });
});

describe('transfer manual', () => {
  let photo: Uint8Array;

  beforeAll(async () => {
    const repos = await getRepos();
    await repos.content.saveDraft('payment.bank', bank, admin);
    await repos.content.publish('payment.bank', admin);
    photo = await sharp({ create: { width: 40, height: 40, channels: 3, background: '#fff' } }).png().toBuffer();
  });

  it('nominal unik: total sama mendapat angka berbeda', async () => {
    const amounts = [];
    for (let index = 0; index < 3; index += 1) {
      const code = await order();
      const started = await startPayment(buyer, code, 'manual');
      if (!started.ok) throw new Error(started.error);
      const { payment, order: saved } = (await paymentOf(buyer, started.paymentId))!;
      expect(payment.amountIdr - saved.totalIdr).toBeGreaterThanOrEqual(1);
      expect(payment.amountIdr - saved.totalIdr).toBeLessThanOrEqual(999);
      amounts.push(payment.amountIdr);
    }
    expect(new Set(amounts).size).toBe(3);
  });

  it('unggah bukti, ditolak, unggah lagi, disetujui', async () => {
    const repos = await getRepos();
    const code = await order();
    const first = await startPayment(buyer, code, 'manual');
    if (!first.ok) throw new Error(first.error);

    expect((await uploadProof(other, first.paymentId, photo)).ok).toBe(false);
    expect((await uploadProof(buyer, first.paymentId, new TextEncoder().encode('bukan gambar sama sekali'))).ok).toBe(false);
    expect((await uploadProof(buyer, first.paymentId, photo)).ok).toBe(true);
    expect(await statusOf(code)).toBe('payment_review');
    expect((await repos.payments.getProof(first.paymentId))!.mime).toBe('image/webp');
    // Bukti tidak masuk pustaka media publik.
    expect((await repos.media.list({})).total).toBe(0);

    await repos.payments.settle(first.paymentId, 'failed', admin, 'Nominal tidak cocok');
    expect(await statusOf(code)).toBe('awaiting_payment');
    expect((await customerOrder(buyer, code))!.payment).toMatchObject({ status: 'failed', note: 'Nominal tidak cocok' });

    const second = await startPayment(buyer, code, 'manual');
    if (!second.ok) throw new Error(second.error);
    expect((await uploadProof(buyer, second.paymentId, photo)).ok).toBe(true);
    await repos.payments.settle(second.paymentId, 'paid', admin);
    expect(await statusOf(code)).toBe('paid');
  });
});

describe('tabel transisi', () => {
  it('admin tidak bisa menandai lunas lewat ubah status', () => {
    for (const status of Object.keys(ORDER_TRANSITIONS) as (keyof typeof ORDER_TRANSITIONS)[]) {
      const next = adminTransitions(status, 'pickup');
      expect(next).not.toContain('paid');
      expect(next).not.toContain('shipped');
    }
  });

  it('menolak lompatan status', async () => {
    const code = await order();
    await expect((await getRepos()).orders.transition(code, 'completed', admin)).rejects.toThrow();
  });
});
