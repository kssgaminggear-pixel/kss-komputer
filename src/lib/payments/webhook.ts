/**
 * Pengolah webhook tanpa ketergantungan Next, supaya mudah diuji. Urutan: penyedia dikenal dan
 * aktif (selain itu 404, sama dengan tidak ada) → batas percobaan → ukuran → tanda tangan/token →
 * terapkan. Isi permintaan tidak pernah dicatat; hanya kolom aman dari adaptor.
 */
import 'server-only';
import { getRepos } from '@/lib/data';
import type { Repos } from '@/lib/data/repos/types';
import { applyGatewayEvent, type ApplyResult } from './apply';
import { getGateway, type Env } from './index';

export const MAX_WEBHOOK_BYTES = 64 * 1024;

export interface WebhookRequest {
  provider: string;
  rawBody: string;
  headers: { get(name: string): string | null };
  ip: string;
  env?: Env;
  repos?: Repos;
}

export interface WebhookResponse {
  status: 200 | 400 | 401 | 404 | 413 | 429;
  body: { ok: boolean; result?: ApplyResult; error?: string };
  retryAfterSec?: number;
}

export async function handleWebhook(request: WebhookRequest): Promise<WebhookResponse> {
  const env = request.env ?? process.env;
  const gateway = getGateway(request.provider, env);
  if (!gateway) return { status: 404, body: { ok: false } };

  const repos = request.repos ?? (await getRepos());
  const limit = await repos.rateLimit.hit(`webhook-${gateway.id}`, request.ip, 60, 240);
  if (!limit.allowed) return { status: 429, body: { ok: false }, retryAfterSec: limit.retryAfterSec };

  if (Buffer.byteLength(request.rawBody) > MAX_WEBHOOK_BYTES) return { status: 413, body: { ok: false } };

  const parsed = gateway.parseWebhook(request.rawBody, request.headers, env);
  if (!parsed.ok) {
    return parsed.reason === 'unauthorized'
      ? { status: 401, body: { ok: false, error: 'unauthorized' } }
      : { status: 400, body: { ok: false, error: 'malformed' } };
  }
  const result = await applyGatewayEvent(repos, gateway.id, parsed.event);
  return { status: 200, body: { ok: true, result } };
}
