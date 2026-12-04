import { Suspense } from 'react';
import type { Metadata } from 'next';
import { connection } from 'next/server';
import { isAdminConfigured } from '@/lib/admin-auth';
import { getRepos } from '@/lib/data';
import { getStorageStatus } from '@/lib/data/mode';
import { LoginForm, type LoginVariant } from './LoginForm';

export const metadata: Metadata = {
  title: 'Masuk Admin — KSS Komputer',
  robots: { index: false, follow: false },
};

interface AdminLoginPageProps {
  searchParams: Promise<{ next?: string | string[] }>;
}

async function loginVariant(): Promise<LoginVariant> {
  if (getStorageStatus().mode === 'off') return 'shared';
  // Database dibaca per permintaan; drivernya memakai waktu sekarang sehingga tidak boleh ikut prerender.
  await connection();
  const { users } = await getRepos();
  if ((await users.countAdmins()) > 0) return 'account';
  return process.env.ADMIN_PASSWORD ? 'claim' : 'setup';
}

async function Login({ searchParams }: AdminLoginPageProps) {
  const params = await searchParams;
  const requested = Array.isArray(params.next) ? params.next[0] : params.next;
  const nextPath = requested && requested.startsWith('/admin') ? requested : '/admin';
  const variant = await loginVariant();

  return <LoginForm nextPath={nextPath} variant={variant} configured={variant !== 'shared' || isAdminConfigured()} />;
}

export default function AdminLoginPage(props: AdminLoginPageProps) {
  return (
    <Suspense fallback={null}>
      <Login {...props} />
    </Suspense>
  );
}
