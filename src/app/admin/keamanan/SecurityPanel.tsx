'use client';

import React, { useActionState } from 'react';
import { KeyRound, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Field, FormMessage, SubmitButton } from '@/components/account/fields';
import { securityAction, type SecurityState } from './actions';

export interface EnrollView {
  secret: string;
  blob: string;
  uri: string;
}

function BackupCodes({ codes }: { codes: string[] }) {
  return (
    <ul aria-label="Kode cadangan" className="mt-3 grid grid-cols-2 gap-2 rounded-md border border-line bg-paper-deep p-3 font-mono text-body-sm" data-backup-codes>
      {codes.map((code) => (
        <li key={code}>{code}</li>
      ))}
    </ul>
  );
}

export function SecurityPanel({
  enrolled,
  backupLeft,
  required,
  enroll,
}: {
  enrolled: boolean;
  backupLeft: number;
  required: boolean;
  enroll: EnrollView | null;
}) {
  const [state, action, pending] = useActionState(securityAction, {} as SecurityState);
  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      <section aria-label="Verifikasi dua langkah" className="rounded-lg border border-line bg-white p-5">
        <h2 className="flex items-center gap-2 text-title text-ink">
          {enrolled ? <ShieldCheck aria-hidden className="h-4 w-4" /> : <ShieldAlert aria-hidden className="h-4 w-4" />}
          Verifikasi dua langkah (2FA)
        </h2>
        <p className="mt-1 text-body-sm text-ink-soft">
          {enrolled
            ? `Aktif. Sisa kode cadangan: ${state.backupCodes?.length ?? backupLeft}.`
            : required
              ? 'Wajib untuk peran Anda. Daftarkan sekarang untuk membuka menu admin lainnya.'
              : 'Belum aktif. Disarankan untuk semua akun.'}
        </p>

        <form action={action} className="mt-4 space-y-3">
          <FormMessage error={state.error} done={state.done} />
          {state.backupCodes && <BackupCodes codes={state.backupCodes} />}

          {!enrolled && enroll && !state.backupCodes && (
            <>
              <p className="text-body-sm text-ink">
                Buka aplikasi autentikator (Google Authenticator, Authy, 1Password) lalu tambah akun dengan kunci berikut.
              </p>
              <Field label="Kunci rahasia" readOnly value={enroll.secret} onFocus={(event) => event.target.select()} data-totp-secret />
              <a href={enroll.uri} className="block break-all text-meta text-ink-soft underline">
                Buka di aplikasi autentikator
              </a>
              <input type="hidden" name="blob" value={enroll.blob} />
              <input type="hidden" name="intent" value="enable" />
              <Field label="Kode 6 digit dari aplikasi" name="code" inputMode="numeric" autoComplete="one-time-code" required />
              <SubmitButton pending={pending}>Aktifkan 2FA</SubmitButton>
            </>
          )}

          {enrolled && (
            <>
              <Field label="Kode 2FA atau kode cadangan (untuk mengubah)" name="code" autoComplete="one-time-code" />
              <div className="flex flex-wrap gap-2">
                <button type="submit" name="intent" value="regenerate" disabled={pending} className="kss-btn-outline h-10">
                  Buat kode cadangan baru
                </button>
                {!required && (
                  <button type="submit" name="intent" value="disable" disabled={pending} className="kss-btn-outline h-10">
                    Matikan 2FA
                  </button>
                )}
              </div>
            </>
          )}
        </form>
      </section>

      <section aria-label="Sesi" className="rounded-lg border border-line bg-white p-5">
        <h2 className="flex items-center gap-2 text-title text-ink">
          <KeyRound aria-hidden className="h-4 w-4" />
          Sesi
        </h2>
        <p className="mb-3 mt-1 text-body-sm text-ink-soft">Sesi admin berlaku 12 jam. Cabut semuanya bila perangkat hilang atau dipakai bersama.</p>
        <SessionButton />
      </section>
    </div>
  );
}

function SessionButton() {
  const [state, action, pending] = useActionState(securityAction, {} as SecurityState);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="intent" value="sessions" />
      <FormMessage error={state.error} done={state.done} />
      <SubmitButton pending={pending} className="kss-btn-outline h-10">
        Cabut semua sesi saya
      </SubmitButton>
    </form>
  );
}