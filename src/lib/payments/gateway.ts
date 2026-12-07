/**
 * Kontrak adaptor gateway (WP C4). Modul murni: tanpa akses database, tanpa jaringan
 * langsung. HTTP lewat `fetch` yang disuntikkan supaya tes memakai tiruan.
 */
import { createHash, timingSafeEqual } from 'node:crypto';

export type Env = Record<string, string | undefined>;
export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export type GatewayId = 'midtrans' | 'xendit';

/** Hasil yang dipahami sistem, terlepas dari istilah penyedia. */
export type GatewayOutcome = 'paid' | 'failed' | 'expired' | 'pending' | 'review' | 'refunded';

export interface ChargeInput {
  /** Id pembayaran kita; dipakai sebagai order_id/external_id di penyedia. */
  paymentId: string;
  orderCode: string;
  amountIdr: number;
  expiresAt: Date;
  /** Halaman status milik kita; tujuan kembali pembeli. */
  returnUrl: string;
  customer?: { name?: string; email?: string; phone?: string };
}

export interface ChargeResult {
  providerRef: string;
  redirectUrl: string;
}

export interface GatewayEvent {
  /** Unik per kejadian di penyedia; kunci idempotensi. */
  eventId: string;
  paymentId: string;
  providerRef: string | null;
  amountIdr: number;
  outcome: GatewayOutcome;
  /** Status mentah penyedia, untuk catatan. */
  rawStatus: string;
  /** Subset aman untuk disimpan: tanpa kunci, tanda tangan, atau data kartu. */
  safePayload: Record<string, string | number | null>;
}

export type WebhookParse =
  | { ok: true; event: GatewayEvent }
  | { ok: false; reason: 'unauthorized' | 'malformed' };

export interface GatewayDeps {
  fetch: FetchLike;
  env: Env;
}

/** Penyedia gateway: dipakai checkout, webhook, dan rekonsiliasi. */
export interface GatewayAdapter {
  id: GatewayId;
  /** Nama env yang dibutuhkan, untuk status di admin (bukan nilainya). */
  requiredEnv: readonly string[];
  /** Hanya benar bila semua env lengkap dan sah. */
  isConfigured(env: Env): boolean;
  createCharge(input: ChargeInput, deps: GatewayDeps): Promise<ChargeResult>;
  /** Verifikasi tanda tangan/token lalu ubah isi menjadi kejadian. Tidak melempar. */
  parseWebhook(rawBody: string, headers: { get(name: string): string | null }, env: Env): WebhookParse;
  /** Status terkini langsung dari penyedia (rekonsiliasi). `null` bila belum ada transaksi. */
  fetchStatus(paymentId: string, expectedAmountIdr: number, deps: GatewayDeps): Promise<GatewayEvent | null>;
  /** Alamat tujuan boleh dialihkan pembeli. */
  isTrustedRedirect(url: string): boolean;
}

/** Perbandingan rahasia tanpa kebocoran waktu; panjang berbeda langsung salah. */
export function safeEqual(a: string, b: string): boolean {
  const left = createHash('sha256').update(a).digest();
  const right = createHash('sha256').update(b).digest();
  return timingSafeEqual(left, right) && a.length === b.length;
}

export const basicAuth = (secret: string): string => `Basic ${Buffer.from(`${secret}:`).toString('base64')}`;

/** Rupiah bulat dari angka atau teks seperti "150000.00". `null` bila bukan rupiah utuh. */
export function parseRupiah(value: unknown): number | null {
  const text = typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : '';
  const match = /^(\d{1,10})(?:\.0{1,2})?$/.exec(text);
  return match ? Number(match[1]) : null;
}

export function jsonObject(raw: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export const str = (value: unknown): string => (typeof value === 'string' ? value : '');

/** Dipakai bersama: rapikan galat penyedia tanpa membocorkan isi respons ke pelanggan. */
export class GatewayError extends Error {
  constructor(
    message: string,
    readonly status?: number
  ) {
    super(message);
    this.name = 'GatewayError';
  }
}

export function hostMatches(url: string, hosts: readonly string[]): boolean {
  if (!URL.canParse(url)) return false;
  const parsed = new URL(url);
  return parsed.protocol === 'https:' && hosts.some((host) => parsed.hostname === host || parsed.hostname.endsWith(`.${host}`));
}
