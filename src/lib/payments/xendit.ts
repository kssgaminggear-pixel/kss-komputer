/**
 * Adaptor Xendit (Invoice: satu halaman bayar berisi VA, QRIS, e-wallet sesuai akun penjual).
 * Murni: kunci dari env yang dioper, HTTP lewat `fetch` suntikan. Dokumen: https://docs.xendit.co
 */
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

export interface XenditConfig {
  secretKey: string;
  callbackToken: string;
}

export const XENDIT_ENV = ['XENDIT_SECRET_KEY', 'XENDIT_CALLBACK_TOKEN'] as const;

export function xenditConfig(env: Env): XenditConfig | null {
  const secretKey = env.XENDIT_SECRET_KEY?.trim();
  const callbackToken = env.XENDIT_CALLBACK_TOKEN?.trim();
  return secretKey && callbackToken ? { secretKey, callbackToken } : null;
}

const API = 'https://api.xendit.co';
const REDIRECT_HOSTS = ['xendit.co'] as const;

export function mapXenditStatus(status: string): GatewayOutcome {
  switch (status.toUpperCase()) {
    case 'PAID':
    case 'SETTLED':
      return 'paid';
    case 'EXPIRED':
      return 'expired';
    case 'FAILED':
      return 'failed';
    default:
      return 'pending';
  }
}

function toEvent(body: Record<string, unknown>): GatewayEvent | null {
  const externalId = str(body.external_id);
  const status = str(body.status);
  const id = str(body.id) || null;
  // Saat lunas, `paid_amount` adalah uang yang benar-benar diterima.
  const amount = parseRupiah(body.paid_amount ?? body.amount) ?? parseRupiah(body.amount);
  if (!externalId || !status || amount === null) return null;
  return {
    eventId: `${id ?? externalId}:${status.toUpperCase()}`,
    paymentId: externalId,
    providerRef: id,
    amountIdr: amount,
    outcome: mapXenditStatus(status),
    rawStatus: status,
    safePayload: {
      external_id: externalId,
      id,
      status,
      amount,
      payment_method: str(body.payment_method) || null,
      payment_channel: str(body.payment_channel) || null,
    },
  };
}

/** Header `x-callback-token` harus sama dengan token di dasbor Xendit. */
export function parseXenditWebhook(rawBody: string, headers: { get(name: string): string | null }, env: Env): WebhookParse {
  const config = xenditConfig(env);
  if (!config) return { ok: false, reason: 'unauthorized' };
  const token = headers.get('x-callback-token');
  if (!token || !safeEqual(token, config.callbackToken)) return { ok: false, reason: 'unauthorized' };
  const body = jsonObject(rawBody);
  if (!body) return { ok: false, reason: 'malformed' };
  const event = toEvent(body);
  return event ? { ok: true, event } : { ok: false, reason: 'malformed' };
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  return jsonObject(await response.text().catch(() => '')) ?? {};
}

export async function createXenditCharge(input: ChargeInput, { fetch, env }: GatewayDeps): Promise<ChargeResult> {
  const config = xenditConfig(env);
  if (!config) throw new GatewayError('Xendit belum dikonfigurasi.');
  const seconds = Math.max(60, Math.ceil((input.expiresAt.getTime() - Date.now()) / 1000));
  const response = await fetch(`${API}/v2/invoices`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: basicAuth(config.secretKey),
      // Percobaan ulang untuk pembayaran yang sama tidak membuat invoice ganda.
      'Idempotency-key': input.paymentId,
    },
    body: JSON.stringify({
      external_id: input.paymentId,
      amount: input.amountIdr,
      currency: 'IDR',
      description: `Pesanan ${input.orderCode}`,
      invoice_duration: seconds,
      success_redirect_url: input.returnUrl,
      failure_redirect_url: input.returnUrl,
      payer_email: input.customer?.email || undefined,
    }),
  });
  const body = await readJson(response);
  const id = str(body.id);
  const redirectUrl = str(body.invoice_url);
  if (!response.ok || !id || !hostMatches(redirectUrl, REDIRECT_HOSTS)) {
    throw new GatewayError('Xendit menolak pembuatan invoice.', response.status);
  }
  return { providerRef: id, redirectUrl };
}

/** GET /v2/invoices?external_id=... mengembalikan daftar; ambil yang cocok. */
export async function fetchXenditStatus(
  paymentId: string,
  _expectedAmountIdr: number,
  { fetch, env }: GatewayDeps
): Promise<GatewayEvent | null> {
  const config = xenditConfig(env);
  if (!config) throw new GatewayError('Xendit belum dikonfigurasi.');
  const response = await fetch(`${API}/v2/invoices?external_id=${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: basicAuth(config.secretKey) },
  });
  if (!response.ok) throw new GatewayError('Xendit tidak bisa dihubungi.', response.status);
  let list: unknown = [];
  try {
    list = JSON.parse(await response.text());
  } catch {
    throw new GatewayError('Balasan Xendit tidak terbaca.');
  }
  const first = Array.isArray(list)
    ? list.find((item: unknown) => item && typeof item === 'object' && str((item as Record<string, unknown>).external_id) === paymentId)
    : null;
  return first ? toEvent(first as Record<string, unknown>) : null;
}

export const xendit: GatewayAdapter = {
  id: 'xendit',
  requiredEnv: XENDIT_ENV,
  isConfigured: (env) => xenditConfig(env) !== null,
  createCharge: createXenditCharge,
  parseWebhook: parseXenditWebhook,
  fetchStatus: fetchXenditStatus,
  isTrustedRedirect: (url) => hostMatches(url, REDIRECT_HOSTS),
};
