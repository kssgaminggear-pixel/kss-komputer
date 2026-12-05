'use client';

import React, { useActionState } from 'react';
import Link from 'next/link';
import { forgotPasswordAction, loginAction, registerAction, resetPasswordAction } from '@/app/akun/actions';
import { Field, FormMessage, SubmitButton } from './fields';
import type { FormState } from './types';

const EMPTY: FormState = {};
const PASSWORD_HINT = 'Minimal 10 karakter.';

export function LoginForm({ next, notice }: { next: string; notice?: string }) {
  const [state, action, pending] = useActionState(loginAction, EMPTY);
  return (
    <form action={action} className="space-y-3">
      <FormMessage error={state.error} done={state.error ? undefined : notice} />
      <input type="hidden" name="next" value={next} />
      <Field label="Nomor WhatsApp atau email" name="identifier" autoComplete="username" required defaultValue={state.values?.identifier} />
      <Field label="Sandi" name="password" type="password" autoComplete="current-password" required />
      <SubmitButton pending={pending}>Masuk</SubmitButton>
      <p className="flex flex-wrap justify-between gap-2 text-body-sm">
        <Link href="/akun/lupa-sandi" className="kss-link">
          Lupa sandi
        </Link>
        <Link href="/akun/daftar" className="kss-link">
          Buat akun baru
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(registerAction, EMPTY);
  return (
    <form action={action} className="space-y-3">
      <FormMessage error={state.error} />
      <Field label="Nama" name="name" autoComplete="name" required minLength={2} maxLength={80} defaultValue={state.values?.name} />
      <Field label="Nomor WhatsApp" name="phoneWa" type="tel" inputMode="tel" autoComplete="tel" required defaultValue={state.values?.phoneWa} />
      <Field label="Email (opsional)" name="email" type="email" autoComplete="email" defaultValue={state.values?.email} />
      <Field label="Sandi" name="password" type="password" autoComplete="new-password" required hint={PASSWORD_HINT} />
      <label className="flex gap-2.5 text-body-sm text-ink-soft">
        <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 shrink-0 accent-ink" />
        <span>
          Saya setuju data ini dipakai untuk akun saya.{' '}
          <Link href="/akun/syarat" className="kss-link">
            Syarat dan Privasi
          </Link>{' '}
          segera terbit.
        </span>
      </label>
      <SubmitButton pending={pending}>Buat akun</SubmitButton>
      <p className="text-body-sm">
        Sudah punya akun?{' '}
        <Link href="/akun/masuk" className="kss-link">
          Masuk
        </Link>
      </p>
    </form>
  );
}

export function ForgotForm() {
  const [state, action, pending] = useActionState(forgotPasswordAction, EMPTY);
  return (
    <form action={action} className="space-y-3">
      <FormMessage error={state.error} done={state.done} />
      <Field label="Nomor WhatsApp atau email" name="identifier" autoComplete="username" required defaultValue={state.values?.identifier} />
      <SubmitButton pending={pending}>Minta tautan</SubmitButton>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPasswordAction, EMPTY);
  return (
    <form action={action} className="space-y-3">
      <FormMessage error={state.error} />
      <input type="hidden" name="token" value={token} />
      <Field label="Sandi baru" name="password" type="password" autoComplete="new-password" required hint={PASSWORD_HINT} />
      <Field label="Ulangi sandi baru" name="confirm" type="password" autoComplete="new-password" required />
      <SubmitButton pending={pending}>Simpan sandi</SubmitButton>
    </form>
  );
}
