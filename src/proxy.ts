import { NextResponse, type NextRequest } from 'next/server';
import { ADMIN_COOKIE, isAdminConfigured, verifySession } from '@/lib/admin-auth';
import { accountsEnabled, isPublicAccountPath } from '@/lib/auth/accounts-enabled';
import { SESSION_COOKIES, SESSION_POLICY, sessionCookie } from '@/lib/auth/session';
import { getStorageStatus } from '@/lib/data/storage-status';

/**
 * Proxy (pengganti middleware di Next 16) untuk menyaring area admin.
 *
 * - /admin/login dan endpoint login/logout selalu terbuka.
 * - Mode `off`: wajib cookie sesi bertanda tangan; tanpa env admin, area ditutup total.
 * - Mode lain: hanya memeriksa cookie ada. Sah tidaknya diputuskan DAL (`src/lib/dal/admin.ts`).
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith('/invoice/')) return invoiceProxy(request);

  if (pathname.startsWith('/penawaran/')) return quoteProxy(request);

  if (pathname === '/akun' || pathname.startsWith('/akun/')) return customerProxy(request);

  if (pathname === '/admin/login' || pathname === '/api/admin/login' || pathname === '/api/admin/login/totp' || pathname === '/api/admin/logout' || pathname.startsWith('/admin/atur-sandi/')) {
    return NextResponse.next();
  }

  if (getStorageStatus().mode === 'off') {
    if (!isAdminConfigured()) {
      return new NextResponse(
        'Admin belum dikonfigurasi. Set ADMIN_PASSWORD dan ADMIN_SESSION_SECRET.',
        {
          status: 503,
          headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
        }
      );
    }
    if (await verifySession(request.cookies.get(ADMIN_COOKIE)?.value)) {
      return NextResponse.next();
    }
  } else if (request.cookies.get(SESSION_COOKIES.admin)?.value) {
    return NextResponse.next();
  }

  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  }

  const loginUrl = new URL('/admin/login', request.url);
  if (pathname !== '/admin') loginUrl.searchParams.set('next', pathname);
  return NextResponse.redirect(loginUrl);
}

/**
 * Saringan kasar akun pelanggan: hanya memeriksa cookie ada. Keputusan akses tetap di
 * `src/lib/dal/customer.ts`. Saat akun belum aktif, halaman sendiri yang menjelaskannya.
 */
function customerProxy(request: NextRequest) {
  if (!accountsEnabled()) return NextResponse.next();
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIES.customer)?.value;

  if (!token) {
    if (isPublicAccountPath(pathname) || request.method !== 'GET') return NextResponse.next();
    const loginUrl = new URL('/akun/masuk', request.url);
    if (pathname !== '/akun') loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  const response = NextResponse.next();
  // Sesi pelanggan bergulir: umur cookie diperpanjang. Hanya GET agar tidak menimpa Server Action keluar/hapus.
  if (request.method === 'GET') {
    response.cookies.set(sessionCookie('customer', token, SESSION_POLICY.customer.ttlSeconds));
  }
  return response;
}

/**
 * Halaman yang di-stream selalu berstatus 200, jadi tautan invoice yang tidak berlaku diberi
 * 404 di sini. Hanya menentukan status; halaman tetap memeriksa token sendiri lewat DAL, dan
 * database tidak dibuka dari Proxy.
 */
async function invoiceProxy(request: NextRequest) {
  const token = /^\/invoice\/([A-Za-z0-9_-]{22})$/.exec(request.nextUrl.pathname)?.[1];
  const missing = () => NextResponse.rewrite(new URL('/tautan-tidak-berlaku', request.url));
  if (!token || getStorageStatus().mode === 'off') return missing();
  const check = await fetch(new URL(`/api/invoice-link/${token}`, request.nextUrl.origin), { cache: 'no-store' }).catch(
    () => null
  );
  return check?.status === 404 ? missing() : NextResponse.next();
}

/** Sama seperti invoice: kode tidak dikenal, draf, dicabut, atau mode off mendapat 404. */
async function quoteProxy(request: NextRequest) {
  const code = /^\/penawaran\/(PNW-[0-9A-Za-z]{4}-[0-9A-Za-z]{4})$/.exec(request.nextUrl.pathname)?.[1];
  const missing = () => NextResponse.rewrite(new URL('/tautan-tidak-berlaku', request.url));
  if (!code || getStorageStatus().mode === 'off') return missing();
  const check = await fetch(new URL(`/api/quote-link/${code}`, request.nextUrl.origin), { cache: 'no-store' }).catch(() => null);
  return check?.status === 404 ? missing() : NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*', '/akun/:path*', '/invoice/:path*', '/penawaran/:path*'],
};
