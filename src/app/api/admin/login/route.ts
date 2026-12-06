import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { ADMIN_COOKIE, createSession, isAdminConfigured } from '@/lib/admin-auth';
import { hashPassword, passwordProblem, verifyPassword } from '@/lib/auth/password';
import { SESSION_POLICY, hashToken, sessionCookie } from '@/lib/auth/session';
import { getRepos } from '@/lib/data';
import { ConflictError } from '@/lib/data/errors';
import { getStorageStatus } from '@/lib/data/mode';

const WINDOW_MS = 5 * 60_000;
const MAX_ATTEMPTS = 5;
const attempts = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const bucket = attempts.get(ip);

  if (!bucket || bucket.resetAt <= now) {
    attempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }

  bucket.count += 1;
  return bucket.count > MAX_ATTEMPTS;
}

/** Bandingkan dua string tanpa membocorkan panjang/isi lewat timing. */
function safeEqual(a: string, b: string): boolean {
  const hashA = createHash('sha256').update(a).digest();
  const hashB = createHash('sha256').update(b).digest();
  return timingSafeEqual(hashA, hashB);
}

function fail(status: number, error: string, message?: string) {
  return NextResponse.json({ error, message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

const tooMany = () => fail(429, 'RATE_LIMITED', 'Terlalu banyak percobaan. Tunggu 5 menit.');

function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for') || '';
  return forwarded.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
}

const field = (body: Record<string, unknown>, name: string): string =>
  typeof body[name] === 'string' ? (body[name] as string) : '';

export async function POST(request: Request) {
  const shared = getStorageStatus().mode === 'off';
  if (shared && !isAdminConfigured()) {
    return fail(503, 'ADMIN_NOT_CONFIGURED', 'Admin belum dikonfigurasi di server.');
  }

  const ip = clientIp(request);
  if (shared && isRateLimited(ip)) return tooMany();

  let body: Record<string, unknown>;
  try {
    body = ((await request.json()) ?? {}) as Record<string, unknown>;
  } catch {
    return fail(400, 'INVALID_BODY');
  }

  return shared ? sharedLogin(body) : accountLogin(request, ip, body);
}

/** Mode `off`: satu sandi bersama dan sesi bertanda tangan, seperti sebelumnya. */
async function sharedLogin(body: Record<string, unknown>) {
  const password = field(body, 'password');
  if (!password || !safeEqual(password, process.env.ADMIN_PASSWORD || '')) {
    return fail(401, 'INVALID_CREDENTIALS', 'Password admin salah.');
  }

  const { token, maxAge } = await createSession();
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: ADMIN_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge,
  });
  response.headers.set('Cache-Control', 'no-store');
  return response;
}

/** Akun per orang. Selama belum ada admin, pemilik mengklaim akun dengan `ADMIN_PASSWORD`. */
async function accountLogin(request: Request, ip: string, body: Record<string, unknown>) {
  const { users, sessions, rateLimit } = await getRepos();
  const email = field(body, 'email').trim().toLowerCase();
  const password = field(body, 'password');
  const window = WINDOW_MS / 1000;

  const byIp = await rateLimit.hit('admin-login-ip', ip, window, MAX_ATTEMPTS * 2);
  const byAccount = await rateLimit.hit('admin-login-account', `${ip}|${email}`, window, MAX_ATTEMPTS);
  // Kunci IP bisa diputar lewat header; batas per email menutup tebakan sandi terdistribusi.
  const byEmail = email ? await rateLimit.hit('admin-login-email', email, window, MAX_ATTEMPTS * 3) : byIp;
  if (!byIp.allowed || !byAccount.allowed || !byEmail.allowed) return tooMany();

  let userId: string;
  let needsCode = false;
  if (body.action === 'claim') {
    const setupPassword = process.env.ADMIN_PASSWORD || '';
    if (!setupPassword || !safeEqual(field(body, 'setupPassword'), setupPassword)) {
      return fail(401, 'INVALID_CREDENTIALS', 'Password admin salah.');
    }
    const problem = passwordProblem(password);
    if (problem) return fail(400, 'WEAK_PASSWORD', problem);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(400, 'INVALID_EMAIL', 'Email tidak sah.');
    try {
      const owner = await users.claimOwner({
        name: field(body, 'name'),
        email,
        passwordHash: await hashPassword(password),
      });
      if (!owner) return fail(409, 'ALREADY_CLAIMED', 'Akun pemilik sudah ada. Muat ulang halaman.');
      userId = owner.id;
    } catch (error) {
      if (error instanceof ConflictError) return fail(400, 'INVALID_BODY', error.message);
      throw error;
    }
  } else {
    const user = email ? await users.findForLogin('admin', email) : null;
    const check = await verifyPassword(password, user?.passwordHash);
    if (!user || !check.ok || user.status !== 'active') {
      return fail(401, 'INVALID_CREDENTIALS', 'Email atau sandi salah.');
    }
    if (check.needsRehash) await users.setPasswordHash(user.id, await hashPassword(password));
    userId = user.id;
    needsCode = user.totpEnabled;
  }

  // Dengan 2FA aktif, sandi benar baru menghasilkan sesi sementara yang hanya bisa ditukar dengan kode.
  const { token } = await sessions.create(userId, 'admin', {
    ipHash: hashToken(ip),
    ua: request.headers.get('user-agent') ?? undefined,
    pending: needsCode,
  });
  const response = NextResponse.json({ ok: true, mfa: needsCode });
  response.cookies.set(sessionCookie('admin', token, needsCode ? 5 * 60 : SESSION_POLICY.admin.ttlSeconds));
  response.headers.set('Cache-Control', 'no-store');
  return response;
}
