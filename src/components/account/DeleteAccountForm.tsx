'use client';

import React, { useActionState } from 'react';
import { deleteAccountAction } from '@/app/akun/actions';
import { Field, FormMessage, SubmitButton } from './fields';
import type { FormState } from './types';

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState(deleteAccountAction, {} as FormState);
  return (
    <form action={action} className="mt-3 space-y-3">
      <FormMessage error={state.error} />
      <Field label="Sandi saat ini" name="password" type="password" autoComplete="current-password" required />
      <label className="flex gap-2.5 text-body-sm text-ink-soft">
        <input type="checkbox" name="confirm" required className="mt-1 h-4 w-4 shrink-0 accent-ink" />
        <span>Saya paham akun tidak bisa dikembalikan.</span>
      </label>
      <SubmitButton pending={pending} className="kss-btn-outline h-11 w-full border-red-700/40 text-red-700">
        Hapus akun saya
      </SubmitButton>
    </form>
  );
}
