/**
 * Status kesehatan penyedia CS: Claude (Anthropic) atau 9Router.
 *
 * Dipakai oleh `/api/cs` (GET) dan `/api/health` agar logika konfigurasi,
 * deteksi endpoint privat, dan cache reachability tidak terduplikasi.
 */
import { checkClaudeModel, DEFAULT_CS_CLAUDE_MODEL } from '@/lib/cs-anthropic';

const HEALTH_CACHE_MS = 30_000;
const CLAUDE_CHECK_TIMEOUT_MS = 4000;
const ANSWER_TIMEOUT_MS = 12_000;
const ANSWER_OK_CACHE_MS = 300_000;
const ANSWER_FAIL_CACHE_MS = 60_000;

export interface CsUpstream {
  baseUrl: string;
  apiKey?: string;
  model: string;
}

export function isPrivateBase(baseUrl: string): boolean {
  try {
    const host = new URL(baseUrl).hostname;
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    );
  } catch {
    return true;
  }
}

export type CsProvider = 'anthropic' | 'agy' | '9router';

/** Alamat gerbang Antigravity lokal (self-host), mis. http://127.0.0.1:20131/v1. Kosong = tidak dipakai. */
export function getCsAgyGatewayUrl(): string {
  if (process.env.VERCEL) return '';
  return (process.env.CS_AGY_GATEWAY_URL || '').trim().replace(/\/+$/, '');
}

/**
 * CS_AI_PROVIDER memaksa penyedia (9router | agy | anthropic). Tanpa paksaan: Claude bila
 * ANTHROPIC_API_KEY terisi; selain itu gerbang Antigravity bila CS_AGY_GATEWAY_URL terisi
 * (hanya self-host, tidak pernah di Vercel); selain itu 9Router.
 */
export function getCsProvider(): CsProvider {
  const forced = process.env.CS_AI_PROVIDER?.trim().toLowerCase();
  if (forced === '9router') return '9router';
  if (forced === 'agy') return getCsAgyGatewayUrl() ? 'agy' : '9router';
  if (process.env.ANTHROPIC_API_KEY?.trim()) return 'anthropic';
  return getCsAgyGatewayUrl() ? 'agy' : '9router';
}

export function getCsClaudeModel(): string {
  return process.env.CS_AI_MODEL?.trim() || DEFAULT_CS_CLAUDE_MODEL;
}

export function getCsUpstream(): CsUpstream {
  return {
    baseUrl: (process.env.NINEROUTER_BASE_URL || 'http://127.0.0.1:20128/v1').replace(/\/+$/, ''),
    apiKey: process.env.NINEROUTER_API_KEY,
    model: process.env.NINEROUTER_MODEL || 'New-Combo',
  };
}

/** Gerbang agy lebih dulu (bila dipilih), lalu 9Router sebagai cadangan langsung. */
export function getCsUpstreamChain(): CsUpstream[] {
  const nine = getCsUpstream();
  if (getCsProvider() !== 'agy') return [nine];
  return [{ baseUrl: getCsAgyGatewayUrl(), apiKey: 'lokal', model: 'kss-cs' }, nine];
}

export interface AgyGatewayStatus {
  up: boolean;
  /** Gerbang sedang memakai agy (bukan mode 9router, istirahat, penuh, kuota rendah, atau batas harian). */
  usingAgy: boolean;
}

let gatewayCache: { at: number; value: AgyGatewayStatus } = { at: 0, value: { up: false, usingAgy: false } };

/** Status gerbang dari /health-nya (tanpa memanggil model). Di-cache 30 detik. */
export async function fetchAgyGatewayStatus(): Promise<AgyGatewayStatus> {
  if (Date.now() - gatewayCache.at < HEALTH_CACHE_MS) return gatewayCache.value;
  let value: AgyGatewayStatus = { up: false, usingAgy: false };
  try {
    const response = await fetch(`${getCsAgyGatewayUrl().replace(/\/v1$/, '')}/health`, {
      signal: AbortSignal.timeout(3000),
      cache: 'no-store',
    });
    if (response.ok) {
      const h = (await response.json()) as Record<string, unknown>;
      value = {
        up: h.ok === true,
        usingAgy:
          h.ok === true &&
          h.mode === 'agy' &&
          h.hooksSah === true &&
          !h.istirahat &&
          !h.kuotaRendah &&
          !h.batasHarianTercapai,
      };
    }
  } catch {
    /* gerbang mati */
  }
  gatewayCache = { at: Date.now(), value };
  return value;
}

export function isCsConfigured(): boolean {
  if (getCsProvider() === 'anthropic' || getCsProvider() === 'agy') return true;
  const { baseUrl, apiKey } = getCsUpstream();
  if (!apiKey) return false;
  if (process.env.VERCEL && isPrivateBase(baseUrl)) return false;
  return true;
}

let healthCache = { at: 0, ok: false };

/** Cek nyata ke penyedia CS, di-cache 30 detik agar tidak membebani tiap request. */
export async function isCsReachable(): Promise<boolean> {
  if (Date.now() - healthCache.at < HEALTH_CACHE_MS) return healthCache.ok;

  if (getCsProvider() === 'anthropic') {
    const status = await checkClaudeModel(getCsClaudeModel(), CLAUDE_CHECK_TIMEOUT_MS);
    healthCache = { at: Date.now(), ok: status === 'ok' };
    return healthCache.ok;
  }

  if (getCsProvider() === 'agy' && (await fetchAgyGatewayStatus()).up) {
    healthCache = { at: Date.now(), ok: true };
    return true;
  }

  const { baseUrl, apiKey } = getCsUpstream();
  try {
    const response = await fetch(`${baseUrl}/models`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(4000),
      cache: 'no-store',
    });
    healthCache = { at: Date.now(), ok: response.ok };
  } catch {
    healthCache = { at: Date.now(), ok: false };
  }
  return healthCache.ok;
}

/**
 * Satu permintaan chat nyata berukuran 1 token. Daftar model bisa tetap tampil walau model CS
 * sendiri sudah tidak ada, jadi hanya ini yang membuktikan CS benar-benar bisa menjawab.
 */
export async function probeCsAnswer(): Promise<boolean> {
  const { baseUrl, apiKey, model } = getCsUpstream();
  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model, max_tokens: 1, stream: false, messages: [{ role: 'user', content: 'ping' }] }),
      signal: AbortSignal.timeout(ANSWER_TIMEOUT_MS),
      cache: 'no-store',
    });
    if (!response.ok) return false;
    const data = (await response.json()) as { choices?: unknown[] };
    return Array.isArray(data.choices) && data.choices.length > 0;
  } catch {
    return false;
  }
}

let answerCache = { at: 0, ok: false };

/** Hasil sehat disimpan lebih lama agar pemantau tidak memicu banyak panggilan AI; kegagalan cepat dicek ulang. */
export async function isCsAnswering(): Promise<boolean> {
  // Claude: jangan memanggil model (berbayar); status dari models.retrieve sudah cukup.
  if (getCsProvider() === 'anthropic') return isCsReachable();
  // Gerbang agy hidup = CS bisa menjawab (agy atau cadangan di dalam gerbang); jangan memakai kuota untuk probe.
  if (getCsProvider() === 'agy' && (await fetchAgyGatewayStatus()).up) return true;
  const age = Date.now() - answerCache.at;
  if (age < (answerCache.ok ? ANSWER_OK_CACHE_MS : ANSWER_FAIL_CACHE_MS)) return answerCache.ok;
  answerCache = { at: Date.now(), ok: await probeCsAnswer() };
  return answerCache.ok;
}

export interface CsHealth {
  configured: boolean;
  reachable: boolean;
  answering: boolean;
  ok: boolean;
  /** Jalur AI yang dipakai sekarang. 'lain' = penyedia selain agy. Hanya 'agy' | 'cadangan' | 'lain' | 'mati' (tanpa kuota, model, atau alasan). */
  csAi: 'agy' | 'cadangan' | 'lain' | 'mati';
}

export async function getCsHealth(): Promise<CsHealth> {
  const configured = isCsConfigured();
  const reachable = configured ? await isCsReachable() : false;
  const answering = reachable ? await isCsAnswering() : false;
  const ok = configured && reachable && answering;
  const csAi: CsHealth['csAi'] = !ok
    ? 'mati'
    : getCsProvider() !== 'agy'
      ? 'lain'
      : (await fetchAgyGatewayStatus()).usingAgy
        ? 'agy'
        : 'cadangan';
  return { configured, reachable, answering, ok, csAi };
}
