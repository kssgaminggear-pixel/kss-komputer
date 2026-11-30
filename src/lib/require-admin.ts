import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ADMIN_COOKIE, verifySession } from '@/lib/admin-auth';

/** Lapis kedua setelah proxy: halaman admin memeriksa sesi sebelum menyiapkan datanya. */
export async function requireAdmin(): Promise<void> {
  const store = await cookies();
  if (!(await verifySession(store.get(ADMIN_COOKIE)?.value))) redirect('/admin/login');
}
