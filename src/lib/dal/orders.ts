/**
 * Checkout, pesanan, dan pembayaran milik pelanggan. Pemanggil mengambil `customerId`
 * dari sesi (`requireCustomer`/`getCustomer`), tidak pernah dari browser. Pesanan orang
 * lain selalu diperlakukan sama dengan pesanan yang tidak ada.
 */
import 'server-only';
import { z } from 'zod';
import { accountsEnabled } from '@/lib/auth/accounts-enabled';
import type { BankAccount } from '@/lib/content/types';
import { getRepos } from '@/lib/data';
import { ConflictError, NotFoundError, StorageDisabledError } from '@/lib/data/errors';
import { normalizePhone } from '@/lib/data/repos/drizzle/accounts';
import type { Order, Payment } from '@/lib/data/repos/types';
import { MAX_IMAGE_BYTES, sniffImage } from '@/lib/media/sniff';
import { priceCart } from '@/lib/orders/pricing';
import { PAYMENT_WINDOW_MS, canCustomerCancel } from '@/lib/orders/transitions';
import { MAX_LINES, MAX_QTY, type CartQuote, type CartRef, type PaymentMethod } from '@/lib/orders/types';
import { getEnabledProviders, getGateway, type Env } from '@/lib/payments';
import type { FetchLike } from '@/lib/payments/gateway';
import { findOrderOf, type Result } from './customer';

const fail = (error: string) => ({ ok: false as const, error });
const TOO_MANY = 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.';
const NOT_FOUND = 'Pesanan tidak ditemukan.';

async function repos() {
  if (!accountsEnabled()) throw new StorageDisabledError('Checkout belum aktif.');
  return getRepos();
}

async function allowed(bucket: string, key: string, windowSec: number, max: number) {
  return (await (await repos()).rateLimit.hit(bucket, key, windowSec, max)).allowed;
}

/** Aturan data yang dilanggar menjadi pesan untuk pengguna; galat lain tetap dilempar. */
async function guarded<T>(task: () => Promise<Result<T>>): Promise<Result<T>> {
  try {
    return await task();
  } catch (error) {
    if (error instanceof ConflictError || error instanceof NotFoundError) return fail(error.message);
    throw error;
  }
}

export async function bankAccount(): Promise<BankAccount | null> {
  return (await (await repos()).content.get('payment.bank')) ?? null;
}

export async function paymentMethods(): Promise<PaymentMethod[]> {
  if (!accountsEnabled()) return [];
  return getEnabledProviders(await bankAccount()).map(({ id, label }) => ({ id, label }));
}

/** Dijalankan sebelum membaca pesanan, sebagai pengganti cron. */
export async function settleOverdueOrders(): Promise<void> {
  await (await repos()).orders.expireOverdue(new Date(Date.now() - PAYMENT_WINDOW_MS));
}

// Checkout

const refsSchema = z
  .array(
    z.object({
      kind: z.enum(['produk', 'paket', 'jasa']),
      id: z.string().min(1).max(200),
      qty: z.number().int().min(1).max(MAX_QTY),
    })
  )
  .min(1, 'Keranjang kosong.')
  .max(MAX_LINES, 'Terlalu banyak baris di keranjang.');

const line = (max: number, label: string) =>
  z.string().trim().min(1, `${label} wajib diisi.`).max(max, `${label} terlalu panjang.`);

const addressSchema = z.object({
  recipient: line(80, 'Nama penerima'),
  phoneWa: z.string().transform((value, context) => {
    const phone = normalizePhone(value);
    if (phone) return phone;
    context.addIssue({ code: 'custom', message: 'Nomor WhatsApp penerima tidak sah.' });
    return z.NEVER;
  }),
  line: line(200, 'Alamat'),
  city: line(80, 'Kota'),
  postalCode: z.string().trim().regex(/^\d{5}$/, 'Kode pos 5 angka.'),
});

const checkoutSchema = z
  .object({
    lines: refsSchema,
    fulfillment: z.enum(['pickup', 'delivery']),
    address: z.unknown().optional(),
    notes: z.string().trim().max(500, 'Catatan terlalu panjang.').optional(),
    /** Total yang dilihat pembeli; hanya dibandingkan, tidak pernah dipakai sebagai harga. */
    expectedTotalIdr: z.number(),
  })
  .transform((value) => ({ ...value, lines: value.lines as CartRef[] }));

export async function quoteCart(input: unknown): Promise<Result<{ quote: CartQuote }>> {
  if (!accountsEnabled()) return fail('Checkout belum aktif.');
  const parsed = refsSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  return { ok: true, quote: await priceCart(parsed.data) };
}

export type PlaceOrderResult =
  | { ok: true; code: string }
  | { ok: false; error: string; /** Diisi bila harga atau ketersediaan berubah. */ quote?: CartQuote };

export async function placeOrder(customerId: string, input: unknown): Promise<PlaceOrderResult> {
  if (!accountsEnabled()) return fail('Checkout belum aktif.');
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const { lines, fulfillment, notes, expectedTotalIdr } = parsed.data;

  let address: z.infer<typeof addressSchema> | null = null;
  if (fulfillment === 'delivery') {
    const checked = addressSchema.safeParse(parsed.data.address ?? {});
    if (!checked.success) return fail(checked.error.issues[0].message);
    address = checked.data;
  }
  if ((await paymentMethods()).length === 0) return fail('Pembayaran di situs belum aktif. Pesan lewat WhatsApp.');
  if (!(await allowed('checkout', customerId, 3600, 10))) return fail(TOO_MANY);

  const quote = await priceCart(lines);
  if (quote.issues.length > 0) return { ok: false, error: 'Ada barang yang tidak bisa dipesan. Periksa keranjang.', quote };
  if (quote.subtotalIdr !== expectedTotalIdr) {
    return { ok: false, error: 'Harga diperbarui. Periksa total lalu kirim lagi.', quote };
  }

  return guarded(async () => {
    const order = await (await repos()).orders.createFromCheckout(
      {
        customerId,
        fulfillment,
        address,
        notes: notes || null,
        lines: quote.lines.map(({ kind, id, name, image, unitPriceIdr, qty }) => ({
          kind,
          refId: id,
          name,
          image,
          unitPriceIdr,
          qty,
        })),
      },
      { kind: 'customer', id: customerId }
    );
    return { ok: true, code: order.code };
  });
}

/** Alamat kirim terakhir, untuk mengisi formulir checkout. */
export async function lastAddress(customerId: string): Promise<Record<string, string> | null> {
  const { orders } = await repos();
  for (const summary of await orders.listForCustomer(customerId)) {
    if (summary.fulfillment === 'delivery') return (await orders.getByCode(summary.code))?.address ?? null;
  }
  return null;
}

// Pesanan dan pembayaran

export interface CustomerOrder {
  order: Order;
  /** Percobaan bayar terbaru. */
  payment: (Payment & { hasProof: boolean }) | null;
  methods: PaymentMethod[];
  bank: BankAccount | null;
}

export async function customerOrder(customerId: string, code: string): Promise<CustomerOrder | null> {
  await settleOverdueOrders();
  const order = await findOrderOf(customerId, code);
  if (!order) return null;
  const [payment = null] = await (await repos()).payments.listForOrder(order.code);
  return { order, payment, methods: await paymentMethods(), bank: await bankAccount() };
}

export interface StartPaymentOptions {
  /** Asal situs untuk tautan kembali dari gateway; dari server, bukan dari browser. */
  origin?: string;
  /** Suntikan untuk tes. */
  fetch?: FetchLike;
  env?: Env;
}

export async function startPayment(
  customerId: string,
  code: string,
  method: string,
  options: StartPaymentOptions = {}
): Promise<Result<{ paymentId: string; provider: PaymentMethod['id']; redirectUrl?: string }>> {
  await settleOverdueOrders();
  const order = await findOrderOf(customerId, code);
  if (!order) return fail(NOT_FOUND);
  const env = options.env ?? process.env;
  const provider = getEnabledProviders(await bankAccount(), env).find((item) => item.id === method);
  if (!provider) return fail('Cara bayar ini tidak tersedia.');
  if (provider.gateway && !options.origin) return fail('Cara bayar ini tidak tersedia.');
  if (!(await allowed('payment-start', customerId, 3600, 20))) return fail(TOO_MANY);

  return guarded(async () => {
    const readyAt = order.events.findLast((event) => event.to === 'awaiting_payment' && event.from !== event.to);
    const { payments } = await repos();
    const actor = { kind: 'customer' as const, id: customerId };
    const payment = await payments.start(
      {
        orderCode: order.code,
        provider: provider.id,
        ...provider.prepare(),
        expiresAt: new Date((readyAt?.createdAt ?? order.createdAt).getTime() + PAYMENT_WINDOW_MS),
      },
      actor
    );
    if (!provider.gateway) return { ok: true, paymentId: payment.id, provider: provider.id };

    try {
      const charge = await provider.gateway.createCharge(
        {
          paymentId: payment.id,
          orderCode: order.code,
          amountIdr: payment.amountIdr,
          expiresAt: payment.expiresAt ?? new Date(Date.now() + PAYMENT_WINDOW_MS),
          returnUrl: `${options.origin}/bayar/status/${payment.id}`,
        },
        { fetch: options.fetch ?? ((input, init) => fetch(input, init)), env }
      );
      await payments.attachCharge(payment.id, charge);
      return { ok: true, paymentId: payment.id, provider: provider.id, redirectUrl: charge.redirectUrl };
    } catch {
      // Transaksi gagal dibuat: pembayaran ditutup supaya pembeli bisa mencoba lagi atau memilih cara lain.
      await payments.settle(payment.id, 'failed', { kind: 'system', id: 'checkout' }, 'Pembayaran online sedang tidak tersedia.');
      return fail('Pembayaran online sedang bermasalah. Coba lagi atau pilih cara bayar lain.');
    }
  });
}

/** Status pembayaran gateway untuk halaman kembali. Hanya dari database, tidak dari query string. */
export async function gatewayPaymentStatus(customerId: string, paymentId: string) {
  const found = await paymentOf(customerId, paymentId);
  if (!found || (found.payment.provider !== 'midtrans' && found.payment.provider !== 'xendit')) return null;
  const adapter = getGateway(found.payment.provider);
  const url = found.payment.redirectUrl;
  return {
    payment: found.payment,
    order: found.order,
    /** Hanya tautan yang masih bisa dipakai dan berasal dari domain penyedia. */
    resumeUrl: found.payment.status === 'pending' && url && adapter?.isTrustedRedirect(url) ? url : null,
  };
}

/** `null` bila pembayaran tidak ada atau milik orang lain. */
export async function paymentOf(customerId: string, paymentId: string) {
  const payment = await (await repos()).payments.get(paymentId);
  if (!payment) return null;
  const order = await findOrderOf(customerId, payment.orderCode);
  return order ? { payment, order } : null;
}

export async function simulatorEnabled(): Promise<boolean> {
  return (await paymentMethods()).some((method) => method.id === 'simulator');
}

export async function simulatePayment(
  customerId: string,
  paymentId: string,
  outcome: unknown
): Promise<Result<{ code: string }>> {
  if (!(await simulatorEnabled())) return fail('Simulator tidak tersedia.');
  if (outcome !== 'paid' && outcome !== 'failed' && outcome !== 'expired') return fail('Hasil tidak dikenal.');
  await settleOverdueOrders();
  const found = await paymentOf(customerId, paymentId);
  if (!found || found.payment.provider !== 'simulator') return fail('Pembayaran tidak ditemukan.');
  return guarded(async () => {
    const note = outcome === 'paid' ? undefined : outcome === 'failed' ? 'Pembayaran gagal.' : 'Waktu bayar habis.';
    await (await repos()).payments.settle(paymentId, outcome, { kind: 'system', id: 'simulator' }, note);
    return { ok: true, code: found.order.code };
  });
}

export async function uploadProof(
  customerId: string,
  paymentId: string,
  bytes: Uint8Array
): Promise<Result<{ code: string }>> {
  await settleOverdueOrders();
  const found = await paymentOf(customerId, paymentId);
  if (!found || found.payment.provider !== 'manual') return fail('Pembayaran tidak ditemukan.');
  if (!(await allowed('payment-proof', customerId, 3600, 10))) return fail(TOO_MANY);
  if (bytes.length > MAX_IMAGE_BYTES) return fail('Gambar terlalu besar (maksimal 4 MB).');
  if (!sniffImage(bytes)) return fail('Berkas bukan gambar JPEG, PNG, WebP, atau AVIF.');

  let data: Buffer;
  try {
    const { default: sharp } = await import('sharp');
    // Dikodekan ulang: metadata (termasuk lokasi) terbuang.
    data = await sharp(bytes, { limitInputPixels: 50_000_000 })
      .rotate()
      .resize(1600, 1600, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
  } catch {
    return fail('Gambar rusak atau terlalu besar untuk diolah.');
  }
  return guarded(async () => {
    await (await repos()).payments.attachProof(
      paymentId,
      { mime: 'image/webp', data },
      { kind: 'customer', id: customerId }
    );
    return { ok: true, code: found.order.code };
  });
}

export async function cancelOrder(customerId: string, code: string): Promise<Result> {
  await settleOverdueOrders();
  const order = await findOrderOf(customerId, code);
  if (!order) return fail(NOT_FOUND);
  if (!canCustomerCancel(order.status)) return fail('Pesanan ini sudah tidak bisa dibatalkan di sini.');
  return guarded(async () => {
    await (await repos()).orders.transition(order.code, 'cancelled', { kind: 'customer', id: customerId });
    return { ok: true };
  });
}
