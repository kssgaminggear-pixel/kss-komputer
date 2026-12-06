import { NextResponse } from 'next/server';
import { SESSION_COOKIES, SESSION_POLICY, hashToken, sessionCookie } from '@/lib/auth/session';
import { verifyLoginSecondFactor } from '@/lib/dal/team';
import { getRepos } from '@/lib/data';
import { getStorageStatus } from '@/lib/data/mode';

const fail = (status: number, error: string, message: string) =>
  NextResponse.json({ error, message }, { status, headers: { 'Cache-Control': 'no-store' } });

/** Langkah kedua login: menukar sesi yang menunggu 2FA dengan sesi penuh. */
export async function POST(request: Request) {
  if (getStorageStatus().mode === 'off') return fail(404, 'NOT_FOUND', 'Tidak tersedia.');
  const cookieHeader = request.headers.get('cookie') ?? '';
  const pendingToken = cookieHeader
    .split(';')
    .map((part) => part.trim().split('='))
    .find(([name]) => name === SESSION_COOKIES.admin)?.[1];
  const body = (await request.json().catch(() => ({}))) as { code?: unknown };
  const code = typeof body.code === 'string' ? body.code.trim().slice(0, 32) : '';

  const { sessions } = await getRepos();
  const pending = pendingToken ? await sessions.resolvePending(pendingToken) : null;
  if (!pending?.role) return fail(401, 'SESSION_EXPIRED', 'Waktu verifikasi habis. Masuk lagi dengan sandi.');

  const check = await verifyLoginSecondFactor({ id: pending.id, role: pending.role, name: pending.name, email: pending.email }, code);
  if (!check.ok) return fail(401, 'INVALID_CODE', check.error);

  await sessions.revoke(pendingToken!);
  const forwarded = request.headers.get('x-forwarded-for') || '';
  const ip = forwarded.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
  const { token } = await sessions.create(pending.id, 'admin', {
    ipHash: hashToken(ip),
    ua: request.headers.get('user-agent') ?? undefined,
  });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(sessionCookie('admin', token, SESSION_POLICY.admin.ttlSeconds));
  response.headers.set('Cache-Control', 'no-store');
  return response;
}
