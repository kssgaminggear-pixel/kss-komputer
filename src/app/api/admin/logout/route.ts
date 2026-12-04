import { draftMode } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { ADMIN_COOKIE } from '@/lib/admin-auth';
import { SESSION_COOKIES, sessionCookie } from '@/lib/auth/session';
import { getRepos } from '@/lib/data';
import { getStorageStatus } from '@/lib/data/mode';

export async function POST(request: NextRequest) {
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: ADMIN_COOKIE,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });

  if (getStorageStatus().mode !== 'off') {
    const token = request.cookies.get(SESSION_COOKIES.admin)?.value;
    if (token) await (await getRepos()).sessions.revoke(token);
    response.cookies.set(sessionCookie('admin', '', 0));
  }

  // Keluar juga menutup pratinjau draf di browser ini.
  (await draftMode()).disable();
  response.headers.set('Cache-Control', 'no-store');
  return response;
}
