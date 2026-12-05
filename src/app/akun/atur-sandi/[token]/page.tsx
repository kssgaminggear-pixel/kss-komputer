import React from 'react';
import { ResetForm } from '@/components/account/AuthForms';
import { AccountPage, AuthPanel } from '../../_components/AccountPage';

type Props = { params: Promise<{ token: string }> };

async function Reset({ params }: Props) {
  const { token } = await params;
  return (
    <AuthPanel title="Atur sandi baru">
      <ResetForm token={token} />
    </AuthPanel>
  );
}

export default function ResetPasswordPage(props: Props) {
  return (
    <AccountPage>
      <Reset {...props} />
    </AccountPage>
  );
}
