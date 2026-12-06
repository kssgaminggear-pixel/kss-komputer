'use client';

import React, { useActionState } from 'react';
import Link from 'next/link';
import { Field, FormMessage, SubmitButton } from '@/components/account/fields';
import { adminResetAction, type AdminResetState } from './actions';

export function AdminResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(adminResetAction, {} as AdminResetState);
  if (state.done) {
    return (
      <div className="space-y-4">
        <FormMessage done="Sandi tersimpan. Silakan masuk." />
        <Link href="/admin/login" className="kss-btn-primary h-11 w-full">
          Ke halaman masuk
        </Link>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-3">
      <FormMessage error={state.error} />
      <input type="hidden" name="token" value={token} />
      <Field label="Sandi baru" name="password" type="password" autoComplete="new-password" required hint="Minimal 10 karakter." />
      <Field label="Ulangi sandi baru" name="confirm" type="password" autoComplete="new-password" required />
      <SubmitButton pending={pending}>Simpan sandi</SubmitButton>
    </form>
  );
}