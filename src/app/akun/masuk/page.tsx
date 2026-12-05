import React from 'react';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/account/AuthForms';
import { safeAccountPath } from '@/lib/auth/accounts-enabled';
import { getCustomer } from '@/lib/dal/customer';
import { AccountPage, AuthPanel } from '../_components/AccountPage';

type Props = { searchParams: Promise<{ next?: string | string[]; sandi?: string; akun?: string }> };

async function Login({ searchParams }: Props) {
  const params = await searchParams;
  const next = safeAccountPath(params.next);
  if (await getCustomer()) redirect(next);
  const notice =
    params.sandi === 'baru'
      ? 'Sandi sudah diganti. Masuk dengan sandi baru.'
      : params.akun === 'dihapus'
        ? 'Akun sudah dihapus.'
        : undefined;
  return (
    <AuthPanel title="Masuk akun">
      <LoginForm next={next} notice={notice} />
    </AuthPanel>
  );
}

export default function LoginPage(props: Props) {
  return (
    <AccountPage>
      <Login {...props} />
    </AccountPage>
  );
}
