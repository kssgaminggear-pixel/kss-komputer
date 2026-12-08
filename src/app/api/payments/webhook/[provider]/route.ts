/**
 * Webhook gateway pembayaran (Midtrans, Xendit). Publik tetapi terkunci: tanpa env lengkap
 * jawabannya 404; tanpa tanda tangan/token yang sah 401. Tidak ada cookie, tidak ada CSRF
 * (pemanggil adalah server penyedia), dan isi permintaan tidak dicatat.
 */
import { NextResponse } from 'next/server';
import { clientIp } from '@/lib/client-ip';
import { handleWebhook } from '@/lib/payments/webhook';

type Context = { params: Promise<{ provider: string }> };

const NO_STORE = { 'Cache-Control': 'private, no-store' };

export async function POST(request: Request, { params }: Context) {
  const { provider } = await params;
  const ip = clientIp(request.headers);
  // Batas ukuran dicek dari header dulu, lalu dari isi sebenarnya di pengolah.
  if (Number(request.headers.get('content-length') ?? 0) > 64 * 1024) {
    return NextResponse.json({ ok: false }, { status: 413, headers: NO_STORE });
  }
  const rawBody = await request.text().catch(() => '');
  const response = await handleWebhook({ provider, rawBody, headers: request.headers, ip });
  return NextResponse.json(response.body, {
    status: response.status,
    headers: { ...NO_STORE, ...(response.retryAfterSec ? { 'Retry-After': String(response.retryAfterSec) } : {}) },
  });
}
