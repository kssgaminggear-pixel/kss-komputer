/**
 * Cron rekonsiliasi pembayaran. Dilindungi `CRON_SECRET` (Vercel mengirim
 * `Authorization: Bearer <CRON_SECRET>`). Tanpa rahasia terpasang jawabannya 503.
 */
import { NextResponse } from 'next/server';
import { accountsEnabled } from '@/lib/auth/accounts-enabled';
import { getRepos } from '@/lib/data';
import { safeEqual } from '@/lib/payments/gateway';
import { reconcilePayments } from '@/lib/payments/reconcile';

export const maxDuration = 60;

const NO_STORE = { 'Cache-Control': 'private, no-store' };

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return NextResponse.json({ ok: false }, { status: 503, headers: NO_STORE });
  const given = /^Bearer (.+)$/.exec(request.headers.get('authorization') ?? '')?.[1] ?? '';
  if (!given || !safeEqual(given, secret)) return NextResponse.json({ ok: false }, { status: 401, headers: NO_STORE });
  if (!accountsEnabled()) return NextResponse.json({ ok: true, skipped: true }, { headers: NO_STORE });

  const report = await reconcilePayments({ repos: await getRepos() });
  return NextResponse.json({ ok: true, ...report }, { headers: NO_STORE });
}
