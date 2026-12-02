/**
 * Status kesehatan upstream CS (9Router).
 *
 * Dipakai oleh `/api/cs` (GET) dan `/api/health` agar logika konfigurasi,
 * deteksi endpoint privat, dan cache reachability tidak terduplikasi.
 */

const HEALTH_CACHE_MS = 30_000;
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

export function getCsUpstream(): CsUpstream {
  return {
    baseUrl: (process.env.NINEROUTER_BASE_URL || 'http://127.0.0.1:20128/v1').replace(/\/+$/, ''),
    apiKey: process.env.NINEROUTER_API_KEY,
    model: process.env.NINEROUTER_MODEL || 'New-Combo',
  };
}

export function isCsConfigured(): boolean {
  const { baseUrl, apiKey } = getCsUpstream();
  if (!apiKey) return false;
  if (process.env.VERCEL && isPrivateBase(baseUrl)) return false;
  return true;
}

let healthCache = { at: 0, ok: false };

/** Cek nyata ke 9Router, di-cache 30 detik agar tidak membebani tiap request. */
export async function isCsReachable(): Promise<boolean> {
  if (Date.now() - healthCache.at < HEALTH_CACHE_MS) return healthCache.ok;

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
}

export async function getCsHealth(): Promise<CsHealth> {
  const configured = isCsConfigured();
  const reachable = configured ? await isCsReachable() : false;
  const answering = reachable ? await isCsAnswering() : false;
  return { configured, reachable, answering, ok: configured && reachable && answering };
}
