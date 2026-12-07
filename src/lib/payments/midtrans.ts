/**
 * Adaptor Midtrans (Snap + notifikasi HTTP). Murni: kunci dibaca dari env yang dioper,
 * HTTP lewat `fetch` suntikan. Dokumen: https://docs.midtrans.com
 */
import { createHash } from 'node:crypto';
import {
  GatewayError,
  basicAuth,
  hostMatches,
  jsonObject,
  parseRupiah,
  safeEqual,
  str,
  type ChargeInput,
  type ChargeResult,
  type Env,
  type GatewayAdapter,
  type GatewayDeps,
  type GatewayEvent,
  type GatewayOutcome,
  type WebhookParse,
} from './gateway';

export interface MidtransConfig {
  serverKey: string;
  clientKey: string;
  env: 'sandbox' | 'production';
}

export const MIDTRANS_ENV = ['MIDTRANS_SERVER_KEY', 'MIDTRANS_CLIENT_KEY', 'MIDTRANS_ENV'] as const;

export function midtransConfig(env: Env): MidtransConfig | null {
  const serverKey = env.MIDTRANS_SERVER_KEY?.trim();
  const clientKey = env.MIDTRANS_CLIENT_KEY?.trim();
  const mode = env.MIDTRANS_ENV?.trim();
  if (!serverKey || !clientKey || (mode !== 'sandbox' && mode !== 'production')) return null;
  return { serverKey, clientKey, env: mode };
}

const SNAP_URL = { sandbox: 'https://app.sandbox.midtrans.com/snap/v1/transactions', production: 'https://app.midtrans.com/snap/v1/transactions' };
const API_URL = { sandbox: 'https://api.sandbox.midtrans.com', production: 'https://api.midtrans.com' };
const REDIRECT_HOSTS = ['midtrans.com'] as const;

/** SHA512(order_id + status_code + gross_amount + serverKey), heksadesimal. */
export function midtransSignature(orderId: string, statusCode: string, grossAmount: string, serverKey: string): string {
  return createHash('sha512').update(`${orderId}${statusCode}${grossAmount}${serverKey}`).digest('hex');
}

export function verifyMidtransSignature(body: Record<string, unknown>, serverKey: string): boolean {
  const given = str(body.signature_key).toLowerCase();
  if (!given) return false;
  const expected = midtransSignature(str(body.order_id), str(body.status_code), str(body.gross_amount), serverKey);
  return safeEqual(given, expected);
}

/**
 * Peta transaction_status/fraud_status ke hasil internal.
 * `capture` kartu hanya lunas bila fraud_status `accept`; `challenge` menunggu tinjauan manual.
 */
export function mapMidtransStatus(transactionStatus: string, fraudStatus?: string): GatewayOutcome {
  switch (transactionStatus) {
    case 'capture':
      if (fraudStatus === 'challenge') return 'review';
      return fraudStatus === 'accept' || !fraudStatus ? 'paid' : 'failed';
    case 'settlement':
      return 'paid';
    case 'pending':
    case 'authorize':
      return 'pending';
    case 'deny':
    case 'cancel':
    case 'failure':
      return 'failed';
    case 'expire':
      return 'expired';
    case 'refund':
    case 'partial_refund':
    case 'chargeback':
    case 'partial_chargeback':
      return 'refunded';
    default:
      return 'pending';
  }
}

/** Hanya kolom aman; tanda tangan dan data kartu tidak ikut. */
function toEvent(body: Record<string, unknown>): GatewayEvent | null {
  const orderId = str(body.order_id);
  const status = str(body.transaction_status);
  const amount = parseRupiah(body.gross_amount);
  if (!orderId || !status || amount === null) return null;
  const fraud = str(body.fraud_status);
  const transactionId = str(body.transaction_id) || null;
  return {
    eventId: `${transactionId ?? orderId}:${status}:${fraud}`,
    paymentId: orderId,
    providerRef: transactionId,
    amountIdr: amount,
    outcome: mapMidtransStatus(status, fraud || undefined),
    rawStatus: status,
    safePayload: {
      order_id: orderId,
      transaction_id: transactionId,
      transaction_status: status,
      fraud_status: fraud || null,
      status_code: str(body.status_code) || null,
      gross_amount: amount,
      payment_type: str(body.payment_type) || null,
    },
  };
}

export function parseMidtransWebhook(rawBody: string, env: Env): WebhookParse {
  const config = midtransConfig(env);
  if (!config) return { ok: false, reason: 'unauthorized' };
  const body = jsonObject(rawBody);
  if (!body) return { ok: false, reason: 'malformed' };
  if (!verifyMidtransSignature(body, config.serverKey)) return { ok: false, reason: 'unauthorized' };
  const event = toEvent(body);
  return event ? { ok: true, event } : { ok: false, reason: 'malformed' };
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  return jsonObject(await response.text().catch(() => '')) ?? {};
}

/** Snap: satu transaksi berisi semua metode (VA, QRIS, e-wallet, kartu) yang aktif di akun penjual. */
export async function createMidtransCharge(input: ChargeInput, { fetch, env }: GatewayDeps): Promise<ChargeResult> {
  const config = midtransConfig(env);
  if (!config) throw new GatewayError('Midtrans belum dikonfigurasi.');
  const minutes = Math.max(1, Math.ceil((input.expiresAt.getTime() - Date.now()) / 60_000));
  const response = await fetch(SNAP_URL[config.env], {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: basicAuth(config.serverKey) },
    body: JSON.stringify({
      transaction_details: { order_id: input.paymentId, gross_amount: input.amountIdr },
      expiry: { unit: 'minute', duration: minutes },
      callbacks: { finish: input.returnUrl },
      customer_details: input.customer && {
        first_name: input.customer.name,
        email: input.customer.email,
        phone: input.customer.phone,
      },
      item_details: [{ id: input.orderCode, price: input.amountIdr, quantity: 1, name: `Pesanan ${input.orderCode}` }],
    }),
  });
  const body = await readJson(response);
  const token = str(body.token);
  const redirectUrl = str(body.redirect_url);
  if (!response.ok || !token || !hostMatches(redirectUrl, REDIRECT_HOSTS)) {
    throw new GatewayError('Midtrans menolak pembuatan transaksi.', response.status);
  }
  return { providerRef: token, redirectUrl };
}

/** GET /v2/{order_id}/status. Balasan memakai bentuk yang sama dengan notifikasi. */
export async function fetchMidtransStatus(
  paymentId: string,
  expectedAmountIdr: number,
  { fetch, env }: GatewayDeps
): Promise<GatewayEvent | null> {
  const config = midtransConfig(env);
  if (!config) throw new GatewayError('Midtrans belum dikonfigurasi.');
  const response = await fetch(`${API_URL[config.env]}/v2/${encodeURIComponent(paymentId)}/status`, {
    headers: { Accept: 'application/json', Authorization: basicAuth(config.serverKey) },
  });
  const body = await readJson(response);
  // 404 di badan balasan berarti pembeli belum memilih metode bayar.
  if (response.status === 404 || str(body.status_code) === '404') return null;
  if (!response.ok) throw new GatewayError('Midtrans tidak bisa dihubungi.', response.status);
  const event = toEvent({ ...body, order_id: body.order_id ?? paymentId, gross_amount: body.gross_amount ?? expectedAmountIdr });
  // Balasan dari kunci kita sendiri; tanda tangan tetap diperiksa bila ada.
  if (body.signature_key !== undefined && !verifyMidtransSignature(body, config.serverKey)) {
    throw new GatewayError('Tanda tangan balasan Midtrans tidak cocok.');
  }
  return event;
}

export const midtrans: GatewayAdapter = {
  id: 'midtrans',
  requiredEnv: MIDTRANS_ENV,
  isConfigured: (env) => midtransConfig(env) !== null,
  createCharge: createMidtransCharge,
  parseWebhook: (rawBody, _headers, env) => parseMidtransWebhook(rawBody, env),
  fetchStatus: fetchMidtransStatus,
  isTrustedRedirect: (url) => hostMatches(url, REDIRECT_HOSTS),
};
