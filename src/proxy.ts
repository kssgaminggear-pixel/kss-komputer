import { NextResponse, type NextRequest } from 'next/server';
import { ADMIN_COOKIE, isAdminConfigured, verifySession } from '@/lib/admin-auth';
import { SESSION_COOKIES } from '@/lib/auth/session';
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

  if (pathname === '/admin/login' || pathname === '/api/admin/login' || pathname === '/api/admin/logout') {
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

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
};
