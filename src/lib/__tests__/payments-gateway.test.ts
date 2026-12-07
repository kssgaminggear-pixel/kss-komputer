import { createHash } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('next/cache', () => ({ cacheTag: () => {}, cacheLife: () => {} }));

import { registerCustomer } from '@/lib/dal/customer';
import { placeOrder, startPayment } from '@/lib/dal/orders';
import { getRepos } from '@/lib/data';
import { isQuoteListing } from '@/lib/marketplace/display';
import { getMarketplaceProducts } from '@/lib/marketplace/server';
import { PAYMENT_WINDOW_MS } from '@/lib/orders/transitions';
import { getEnabledProviders, getGateway, gatewayStatuses } from '@/lib/payments';
import { applyGatewayEvent } from '@/lib/payments/apply';
import type { FetchLike } from '@/lib/payments/gateway';
import { mapMidtransStatus, midtrans, midtransConfig, verifyMidtransSignature } from '@/lib/payments/midtrans';
import { reconcilePayments } from '@/lib/payments/reconcile';
import { handleWebhook } from '@/lib/payments/webhook';
import { mapXenditStatus, xendit, xenditConfig } from '@/lib/payments/xendit';

// Semua kunci di bawah palsu.
const SERVER_KEY = 'SB-Mid-server-FAKE-0000';
const ENV = {
  ...process.env,
  MIDTRANS_SERVER_KEY: SERVER_KEY,
  MIDTRANS_CLIENT_KEY: 'SB-Mid-client-FAKE-0000',
  MIDTRANS_ENV: 'sandbox',
  XENDIT_SECRET_KEY: 'xnd_development_FAKE',
  XENDIT_CALLBACK_TOKEN: 'cb-token-FAKE',
};
const ORIGIN = 'http://localhost:3134';

const signature = (orderId: string, code: string, gross: string, key = SERVER_KEY) =>
  createHash('sha512').update(orderId + code + gross + key).digest('hex');

function midtransBody(paymentId: string, amount: number, status: string, extra: Record<string, string> = {}) {
  const gross = `${amount}.00`;
  return JSON.stringify({
    order_id: paymentId,
    status_code: '200',
    gross_amount: gross,
    transaction_status: status,
    transaction_id: `trx-${paymentId}`,
    payment_type: 'qris',
    signature_key: signature(paymentId, '200', gross),
    card_number: '4811-XXXX',
    ...extra,
  });
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const headers = (values: Record<string, string> = {}) => new Headers(values);

describe('Midtrans: tanda tangan dan status', () => {
  it('menerima tanda tangan sah dan menolak yang salah atau nominal berubah', () => {
    const body = { order_id: 'A1', status_code: '200', gross_amount: '150000.00', signature_key: signature('A1', '200', '150000.00') };
    expect(verifyMidtransSignature(body, SERVER_KEY)).toBe(true);
    expect(verifyMidtransSignature(body, 'kunci-lain')).toBe(false);
    expect(verifyMidtransSignature({ ...body, gross_amount: '1.00' }, SERVER_KEY)).toBe(false);
    expect(verifyMidtransSignature({ ...body, signature_key: 'x'.repeat(128) }, SERVER_KEY)).toBe(false);
    expect(verifyMidtransSignature({ ...body, signature_key: undefined }, SERVER_KEY)).toBe(false);
  });

  it('memetakan transaction_status dan fraud_status', () => {
    expect(mapMidtransStatus('settlement')).toBe('paid');
    expect(mapMidtransStatus('capture', 'accept')).toBe('paid');
    expect(mapMidtransStatus('capture', 'challenge')).toBe('review');
    expect(mapMidtransStatus('capture', 'deny')).toBe('failed');
    expect(mapMidtransStatus('pending')).toBe('pending');
    expect(mapMidtransStatus('deny')).toBe('failed');
    expect(mapMidtransStatus('cancel')).toBe('failed');
    expect(mapMidtransStatus('expire')).toBe('expired');
    expect(mapMidtransStatus('refund')).toBe('refunded');
    expect(mapMidtransStatus('tidak-dikenal')).toBe('pending');
  });

  it('webhook tanpa tanda tangan sah ditolak dan kolom sensitif tidak ikut', () => {
    const bad = midtrans.parseWebhook(midtransBody('P1', 1000, 'settlement', { signature_key: 'salah' }), headers(), ENV);
    expect(bad).toEqual({ ok: false, reason: 'unauthorized' });
    expect(midtrans.parseWebhook('bukan json', headers(), ENV)).toEqual({ ok: false, reason: 'malformed' });
    const good = midtrans.parseWebhook(midtransBody('P1', 1000, 'settlement'), headers(), ENV);
    if (!good.ok) throw new Error('harus sah');
    expect(good.event).toMatchObject({ paymentId: 'P1', amountIdr: 1000, outcome: 'paid' });
    expect(JSON.stringify(good.event.safePayload)).not.toMatch(/signature|card|4811/);
  });
});

describe('Xendit: token dan status', () => {
  const body = JSON.stringify({ id: 'inv-1', external_id: 'P2', status: 'PAID', amount: 2500, paid_amount: 2500, payment_method: 'QRIS', secret: 'x' });

  it('token callback salah atau kosong ditolak', () => {
    expect(xendit.parseWebhook(body, headers({ 'x-callback-token': 'salah' }), ENV)).toEqual({ ok: false, reason: 'unauthorized' });
    expect(xendit.parseWebhook(body, headers(), ENV)).toEqual({ ok: false, reason: 'unauthorized' });
    const ok = xendit.parseWebhook(body, headers({ 'x-callback-token': ENV.XENDIT_CALLBACK_TOKEN }), ENV);
    if (!ok.ok) throw new Error('harus sah');
    expect(ok.event).toMatchObject({ paymentId: 'P2', amountIdr: 2500, outcome: 'paid', eventId: 'inv-1:PAID' });
    expect(JSON.stringify(ok.event.safePayload)).not.toContain('secret');
  });

  it('memetakan status', () => {
    expect(mapXenditStatus('PAID')).toBe('paid');
    expect(mapXenditStatus('SETTLED')).toBe('paid');
    expect(mapXenditStatus('EXPIRED')).toBe('expired');
    expect(mapXenditStatus('FAILED')).toBe('failed');
    expect(mapXenditStatus('PENDING')).toBe('pending');
  });
});

describe('env kosong berarti nonaktif', () => {
  it('konfigurasi tidak lengkap atau tidak sah', () => {
    expect(midtransConfig({})).toBeNull();
    expect(midtransConfig({ ...ENV, MIDTRANS_ENV: 'staging' })).toBeNull();
    expect(midtransConfig({ ...ENV, MIDTRANS_CLIENT_KEY: '' })).toBeNull();
    expect(xenditConfig({ XENDIT_SECRET_KEY: 'a' })).toBeNull();
    expect(midtransConfig(ENV)?.env).toBe('sandbox');
  });

  it('tidak tampil di checkout dan webhook-nya 404', async () => {
    const dev = { NODE_ENV: 'development' } as Record<string, string>;
    expect(getEnabledProviders(null, dev).map((p) => p.id)).toEqual(['simulator']);
    expect(getEnabledProviders(null, { ...dev, ...ENV, NODE_ENV: 'development' }).map((p) => p.id)).toEqual(['midtrans', 'xendit', 'simulator']);
    expect(getGateway('midtrans', dev)).toBeNull();
    expect(getGateway('tidak-ada', ENV)).toBeNull();
    const response = await handleWebhook({ provider: 'midtrans', rawBody: '{}', headers: headers(), ip: '1.1.1.1', env: dev });
    expect(response.status).toBe(404);
  });

  it('status admin hanya memuat nama env, bukan nilai', () => {
    const none = gatewayStatuses({});
    expect(none.map((s) => s.state)).toEqual(['missing', 'missing']);
    const partial = gatewayStatuses({ MIDTRANS_SERVER_KEY: SERVER_KEY });
    expect(partial[0].state).toBe('partial');
    expect(partial[0].missing).toEqual(['MIDTRANS_CLIENT_KEY', 'MIDTRANS_ENV']);
    expect(JSON.stringify(gatewayStatuses(ENV))).not.toContain('FAKE');
    expect(gatewayStatuses(ENV).map((s) => s.state)).toEqual(['active', 'active']);
  });
});

describe('pembuatan transaksi (fetch tiruan)', () => {
  const input = { paymentId: 'P3', orderCode: 'KSS-1', amountIdr: 9000, expiresAt: new Date(Date.now() + 3_600_000), returnUrl: `${ORIGIN}/bayar/status/P3` };

  it('Midtrans memanggil Snap sandbox dengan Basic auth dan menolak tautan di luar domain', async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    const ok: FetchLike = async (url, init) => {
      calls.push({ url, init });
      return json({ token: 'tok', redirect_url: 'https://app.sandbox.midtrans.com/snap/v4/redirection/tok' }, 201);
    };
    const charge = await midtrans.createCharge(input, { fetch: ok, env: ENV });
    expect(charge.redirectUrl).toContain('midtrans.com');
    expect(calls[0].url).toBe('https://app.sandbox.midtrans.com/snap/v1/transactions');
    expect((calls[0].init!.headers as Record<string, string>).Authorization).toBe(`Basic ${Buffer.from(`${SERVER_KEY}:`).toString('base64')}`);
    const sent = JSON.parse(String(calls[0].init!.body));
    expect(sent.transaction_details).toEqual({ order_id: 'P3', gross_amount: 9000 });

    const evil: FetchLike = async () => json({ token: 'tok', redirect_url: 'https://midtrans.com.evil.example/x' });
    await expect(midtrans.createCharge(input, { fetch: evil, env: ENV })).rejects.toThrow();
    const down: FetchLike = async () => json({}, 500);
    await expect(midtrans.createCharge(input, { fetch: down, env: ENV })).rejects.toThrow();
  });

  it('Xendit membuat invoice dengan external_id = id pembayaran', async () => {
    let sent: Record<string, unknown> = {};
    const ok: FetchLike = async (_url, init) => {
      sent = JSON.parse(String(init!.body));
      return json({ id: 'inv-9', invoice_url: 'https://checkout.xendit.co/web/inv-9' });
    };
    const charge = await xendit.createCharge(input, { fetch: ok, env: ENV });
    expect(charge).toEqual({ providerRef: 'inv-9', redirectUrl: 'https://checkout.xendit.co/web/inv-9' });
    expect(sent).toMatchObject({ external_id: 'P3', amount: 9000, currency: 'IDR' });
  });
});

// Alur lengkap di database lokal (PGlite)

const product = getMarketplaceProducts().find((item) => item.stock === 'ready' && item.priceIdr > 100_000 && !isQuoteListing(item.name))!;
let buyer: string;
let buyers = 0;

/** Batas checkout per pelanggan 10 per jam: ganti pembeli di setiap pesanan. */
async function freshBuyer() {
  buyers += 1;
  const result = await registerCustomer(
    { name: 'Pembeli Gateway', phoneWa: `08120000${4000 + buyers}`, email: '', password: 'kuda-biru-lari-pagi', consent: true },
    `ip-gateway-${buyers}`
  );
  if (!result.ok) throw new Error(result.error);
  return result.userId;
}

async function newGatewayPayment(provider: 'midtrans' | 'xendit' = 'midtrans') {
  buyer = await freshBuyer();
  const placed = await placeOrder(buyer, {
    lines: [{ kind: 'produk', id: product.id, qty: 1 }],
    fulfillment: 'pickup',
    expectedTotalIdr: product.priceIdr,
  });
  if (!placed.ok) throw new Error(placed.error);
  const fake: FetchLike = async () =>
    json(provider === 'midtrans' ? { token: 't', redirect_url: 'https://app.sandbox.midtrans.com/snap/v4/redirection/t' } : { id: 'inv', invoice_url: 'https://checkout.xendit.co/web/inv' });
  const started = await startPayment(buyer, placed.code, provider, { origin: ORIGIN, fetch: fake, env: ENV });
  if (!started.ok) throw new Error(started.error);
  return { code: placed.code, paymentId: started.paymentId, redirectUrl: started.redirectUrl };
}

const hook = (provider: string, rawBody: string, ip = '9.9.9.9', hdrs: Record<string, string> = {}) =>
  handleWebhook({ provider, rawBody, headers: headers(hdrs), ip, env: ENV });

const orderStatus = async (code: string) => (await (await getRepos()).orders.getByCode(code))!.status;
const paymentStatus = async (id: string) => (await (await getRepos()).payments.get(id))!.status;

beforeAll(async () => {
  const result = await registerCustomer(
    { name: 'Pembeli Gateway', phoneWa: '081200000301', email: '', password: 'kuda-biru-lari-pagi', consent: true },
    'ip-gateway'
  );
  if (!result.ok) throw new Error(result.error);
  buyer = result.userId;
}, 60_000);

afterAll(() => {
  (globalThis as typeof globalThis & { __kssDb?: unknown }).__kssDb = undefined;
});

describe('checkout gateway', () => {
  it('membuat pembayaran pending dengan tautan penyedia; kegagalan penyedia menutupnya', async () => {
    const { paymentId, redirectUrl } = await newGatewayPayment();
    expect(redirectUrl).toContain('midtrans.com');
    const repos = await getRepos();
    expect(await paymentStatus(paymentId)).toBe('pending');
    expect((await repos.payments.get(paymentId))!.redirectUrl).toBe(redirectUrl);

    const placed = await placeOrder(buyer, { lines: [{ kind: 'produk', id: product.id, qty: 1 }], fulfillment: 'pickup', expectedTotalIdr: product.priceIdr });
    if (!placed.ok) throw new Error(placed.error);
    const down: FetchLike = async () => json({}, 500);
    const failed = await startPayment(buyer, placed.code, 'midtrans', { origin: ORIGIN, fetch: down, env: ENV });
    expect(failed.ok).toBe(false);
    const [latest] = await repos.payments.listForOrder(placed.code);
    expect(latest.status).toBe('failed');
    expect(await orderStatus(placed.code)).toBe('awaiting_payment');
  });

  it('metode gateway ditolak bila env tidak lengkap atau tanpa origin', async () => {
    const placed = await placeOrder(buyer, { lines: [{ kind: 'produk', id: product.id, qty: 1 }], fulfillment: 'pickup', expectedTotalIdr: product.priceIdr });
    if (!placed.ok) throw new Error(placed.error);
    expect((await startPayment(buyer, placed.code, 'midtrans', { origin: ORIGIN, env: { ...ENV, MIDTRANS_ENV: '' } })).ok).toBe(false);
    expect((await startPayment(buyer, placed.code, 'midtrans', { env: ENV })).ok).toBe(false);
  });
});

describe('webhook', () => {
  it('lunas: pembayaran paid, pesanan paid, invoice lunas; kiriman ulang tanpa efek', async () => {
    const { code, paymentId } = await newGatewayPayment();
    const amount = (await (await getRepos()).payments.get(paymentId))!.amountIdr;
    const raw = midtransBody(paymentId, amount, 'settlement');

    const first = await hook('midtrans', raw);
    expect(first).toMatchObject({ status: 200, body: { ok: true, result: 'applied' } });
    expect(await paymentStatus(paymentId)).toBe('paid');
    expect(await orderStatus(code)).toBe('paid');
    const invoice = await (await getRepos()).invoices.getByOrderCode(code);
    expect(invoice?.status).toBe('paid');

    const events = await (await getRepos()).audit.list({ entity: 'payment', page: 1, pageSize: 100 });
    const before = events.total;
    expect((await hook('midtrans', raw)).body.result).toBe('duplicate');
    expect((await (await getRepos()).audit.list({ entity: 'payment', page: 1, pageSize: 100 })).total).toBe(before);
    expect(await orderStatus(code)).toBe('paid');
  });

  it('tanda tangan salah 401 dan tidak mengubah apa pun', async () => {
    const { code, paymentId } = await newGatewayPayment();
    const amount = (await (await getRepos()).payments.get(paymentId))!.amountIdr;
    const response = await hook('midtrans', midtransBody(paymentId, amount, 'settlement', { signature_key: signature(paymentId, '200', `${amount}.00`, 'kunci-lain') }));
    expect(response.status).toBe(401);
    expect(await paymentStatus(paymentId)).toBe('pending');
    expect(await orderStatus(code)).toBe('awaiting_payment');
  });

  it('nominal tidak cocok ditandai dan tidak melunasi', async () => {
    const { code, paymentId } = await newGatewayPayment();
    const response = await hook('midtrans', midtransBody(paymentId, 1000, 'settlement'));
    expect(response.body.result).toBe('amount_mismatch');
    expect(await paymentStatus(paymentId)).toBe('pending');
    expect(await orderStatus(code)).toBe('awaiting_payment');
    const flagged = await (await getRepos()).payments.listFlaggedEvents();
    expect(flagged.some((event) => event.paymentId === paymentId && event.outcome === 'amount_mismatch')).toBe(true);
  });

  it('status mundur diabaikan dan pembayaran terlambat ditandai', async () => {
    const paid = await newGatewayPayment();
    const amount = (await (await getRepos()).payments.get(paid.paymentId))!.amountIdr;
    await hook('midtrans', midtransBody(paid.paymentId, amount, 'settlement'));
    expect((await hook('midtrans', midtransBody(paid.paymentId, amount, 'expire'))).body.result).toBe('ignored_regression');
    expect(await paymentStatus(paid.paymentId)).toBe('paid');

    const late = await newGatewayPayment();
    const repos = await getRepos();
    await repos.payments.settle(late.paymentId, 'expired', { kind: 'system', id: 'uji' });
    const lateAmount = (await repos.payments.get(late.paymentId))!.amountIdr;
    expect((await hook('midtrans', midtransBody(late.paymentId, lateAmount, 'settlement'))).body.result).toBe('late_paid');
    expect(await paymentStatus(late.paymentId)).toBe('expired');
  });

  it('gagal dan pending, serta id asing', async () => {
    const { code, paymentId } = await newGatewayPayment();
    const amount = (await (await getRepos()).payments.get(paymentId))!.amountIdr;
    expect((await hook('midtrans', midtransBody(paymentId, amount, 'pending'))).body.result).toBe('noop');
    expect((await hook('midtrans', midtransBody(paymentId, amount, 'deny'))).body.result).toBe('applied');
    expect(await paymentStatus(paymentId)).toBe('failed');
    expect(await orderStatus(code)).toBe('awaiting_payment');
    expect((await hook('midtrans', midtransBody('tidak-ada', 5, 'settlement'))).body.result).toBe('unknown');
  });

  it('Xendit: token benar melunasi, token salah 401, penyedia tertukar diabaikan', async () => {
    const { code, paymentId } = await newGatewayPayment('xendit');
    const amount = (await (await getRepos()).payments.get(paymentId))!.amountIdr;
    const raw = JSON.stringify({ id: 'inv', external_id: paymentId, status: 'PAID', amount, paid_amount: amount });
    expect((await hook('xendit', raw, '8.8.8.8', { 'x-callback-token': 'salah' })).status).toBe(401);
    expect((await hook('xendit', raw, '8.8.8.8', { 'x-callback-token': ENV.XENDIT_CALLBACK_TOKEN })).body.result).toBe('applied');
    expect(await orderStatus(code)).toBe('paid');

    const other = await newGatewayPayment('midtrans');
    const otherAmount = (await (await getRepos()).payments.get(other.paymentId))!.amountIdr;
    const crossed = JSON.stringify({ id: 'inv', external_id: other.paymentId, status: 'PAID', amount: otherAmount });
    expect((await hook('xendit', crossed, '8.8.8.8', { 'x-callback-token': ENV.XENDIT_CALLBACK_TOKEN })).body.result).toBe('unknown');
    expect(await paymentStatus(other.paymentId)).toBe('pending');
  });

  it('dibatasi per IP dan menolak isi terlalu besar', async () => {
    const big = JSON.stringify({ pad: 'x'.repeat(70 * 1024) });
    expect((await hook('midtrans', big, '7.7.7.7')).status).toBe(413);
    let last = 200;
    for (let i = 0; i < 245; i += 1) last = (await hook('midtrans', '{}', '6.6.6.6')).status;
    expect(last).toBe(429);
  }, 60_000);

  it('penerapan ulang kejadian yang sama bersamaan tidak ganda', async () => {
    const { paymentId, code } = await newGatewayPayment();
    const repos = await getRepos();
    const amount = (await repos.payments.get(paymentId))!.amountIdr;
    const parsed = midtrans.parseWebhook(midtransBody(paymentId, amount, 'settlement'), headers(), ENV);
    if (!parsed.ok) throw new Error('harus sah');
    const results = await Promise.all([applyGatewayEvent(repos, 'midtrans', parsed.event), applyGatewayEvent(repos, 'midtrans', parsed.event)]);
    expect(results.filter((r) => r === 'applied')).toHaveLength(1);
    expect(await orderStatus(code)).toBe('paid');
  });
});

describe('rekonsiliasi', () => {
  it('menyelaraskan pembayaran yang webhook-nya hilang', async () => {
    const { code, paymentId } = await newGatewayPayment();
    const amount = (await (await getRepos()).payments.get(paymentId))!.amountIdr;
    const fetchStatus: FetchLike = async (url) => {
      expect(url).toContain(`/v2/${paymentId}/status`);
      return json({ order_id: paymentId, transaction_id: 't1', transaction_status: 'settlement', status_code: '200', gross_amount: `${amount}.00` });
    };
    const report = await reconcilePayments({ repos: await getRepos(), env: ENV, fetch: fetchStatus, now: new Date(Date.now() + 10 * 60_000) });
    expect(report.synced).toBeGreaterThanOrEqual(1);
    expect(await orderStatus(code)).toBe('paid');
  });

  it('menutup pembayaran lewat batas bila penyedia tidak mengenalnya, dan galat penyedia dihitung', async () => {
    const stuck = await newGatewayPayment();
    const erroring = await newGatewayPayment();
    const repos = await getRepos();
    const now = new Date(Date.now() + PAYMENT_WINDOW_MS + 20 * 60_000);
    const fetchMixed: FetchLike = async (url) =>
      url.includes(erroring.paymentId) ? json({}, 500) : url.includes(stuck.paymentId) ? json({ status_code: '404' }, 404) : json({}, 404);
    const report = await reconcilePayments({ repos, env: ENV, fetch: fetchMixed, now });
    expect(report.expired).toBeGreaterThanOrEqual(1);
    expect(report.errors).toBeGreaterThanOrEqual(1);
    expect(await paymentStatus(stuck.paymentId)).toBe('expired');
    expect(await paymentStatus(erroring.paymentId)).toBe('expired');
  });

  it('tanpa env gateway rekonsiliasi tidak memanggil penyedia', async () => {
    const { paymentId } = await newGatewayPayment();
    const spy = vi.fn(async () => json({}));
    const report = await reconcilePayments({ repos: await getRepos(), env: { NODE_ENV: 'development' }, fetch: spy, now: new Date(Date.now() + 10 * 60_000) });
    expect(spy).not.toHaveBeenCalled();
    expect(report.checked).toBe(0);
    expect(await paymentStatus(paymentId)).toBe('pending');
  });
});
