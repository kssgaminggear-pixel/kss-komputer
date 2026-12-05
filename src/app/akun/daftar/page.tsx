import React from 'react';
import { redirect } from 'next/navigation';
import { RegisterForm } from '@/components/account/AuthForms';
import { getCustomer } from '@/lib/dal/customer';
import { AccountPage, AuthPanel } from '../_components/AccountPage';

async function Register() {
  if (await getCustomer()) redirect('/akun');
  return (
    <AuthPanel title="Buat akun">
      <RegisterForm />
    </AuthPanel>
  );
}

export default function RegisterPage() {
  return (
    <AccountPage>
      <Register />
    </AccountPage>
  );
}
