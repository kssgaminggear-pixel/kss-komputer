'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { AlertTriangle, KeyRound, Loader2, LockKeyhole } from 'lucide-react';

/** `shared` = sandi bersama (mode off), `claim` = buat pemilik pertama, `setup` = belum bisa diklaim. */
export type LoginVariant = 'shared' | 'account' | 'claim' | 'setup';

const INPUT =
  'w-full rounded-sm border border-zinc-300 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-500 focus:border-orange-600 focus:outline-none disabled:opacity-50';

function Field({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mb-1 block font-mono text-micro font-bold uppercase tracking-wider text-zinc-500">{label}</span>
      <input required className={INPUT} {...props} />
    </label>
  );
}

export function LoginForm({
  nextPath,
  variant,
  configured,
}: {
  nextPath: string;
  variant: LoginVariant;
  configured: boolean;
}) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const claim = variant === 'claim';
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [needsCode, setNeedsCode] = useState(false);
  const [code, setCode] = useState('');

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch(needsCode ? '/api/admin/login/totp' : '/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          needsCode
            ? { code }
            : variant === 'shared'
              ? { password }
              : claim
                ? { action: 'claim', name, email, password, setupPassword }
                : { email, password }
        ),
      });
      const data = (await response.json().catch(() => ({}))) as { message?: string; mfa?: boolean };

      if (!response.ok) {
        setError(data.message || 'Gagal masuk. Periksa password Anda.');
        if (needsCode && response.status === 401 && !data.message?.includes('salah')) setNeedsCode(false);
        return;
      }
      if (data.mfa) {
        setNeedsCode(true);
        setPassword('');
        return;
      }

      router.replace(nextPath);
      router.refresh();
    } catch {
      setError('Tidak dapat menghubungi server. Coba lagi.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="kss-container flex min-h-[70vh] items-center justify-center py-12">
      <div className="w-full max-w-sm rounded-md border border-zinc-200 bg-white p-6 shadow-xs">
        <div className="mb-5 flex items-center gap-2">
          <Image
            src="/images/brand/kss-logo-dark.png"
            alt="KSS Komputer"
            width={32}
            height={32}
            className="h-8 w-8 object-contain"
          />
          <div>
            <div className="font-mono text-micro font-bold uppercase tracking-wider text-orange-700">
              Admin Portal
            </div>
            <div className="text-xs font-bold text-zinc-900">KSS Komputer</div>
          </div>
        </div>

        <h1 className="text-lg font-bold tracking-tight text-zinc-900">
          {claim || variant === 'setup' ? 'Klaim akun pemilik' : 'Masuk admin'}
        </h1>
        <p className="mt-1 text-meta leading-relaxed text-zinc-500">
          Ubah hero, banner, dan pengumuman situs, serta alat harga. Sesi berlaku 12 jam.
        </p>

        {!configured && (
          <div className="mt-4 flex items-start gap-2 rounded-sm border border-amber-300 bg-amber-50 p-3 text-meta leading-relaxed text-amber-800">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Admin belum dikonfigurasi. Set variabel <code className="font-mono">ADMIN_PASSWORD</code>{' '}
              dan <code className="font-mono">ADMIN_SESSION_SECRET</code> di server.
            </span>
          </div>
        )}

        {variant === 'setup' && (
          <p className="mt-4 rounded-sm border border-amber-300 bg-amber-50 p-3 text-meta leading-relaxed text-amber-800">
            Belum ada akun admin. Set <code className="font-mono">ADMIN_PASSWORD</code> untuk mengklaim akun pemilik di
            sini, atau di komputer lokal hentikan server lalu jalankan{' '}
            <code className="font-mono">npm run admin:create</code>.
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3" hidden={variant === 'setup'}>
          {needsCode && (
            <Field
              label="Kode 2FA atau kode cadangan"
              name="code"
              inputMode="text"
              autoComplete="one-time-code"
              autoFocus
              value={code}
              onChange={(event) => setCode(event.target.value)}
              disabled={loading}
            />
          )}
          {!needsCode && claim && (
            <>
              <Field
                label="Password admin lama"
                type="password"
                autoComplete="off"
                value={setupPassword}
                onChange={(event) => setSetupPassword(event.target.value)}
                disabled={loading}
              />
              <Field
                label="Nama"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                disabled={loading}
              />
            </>
          )}
          {variant !== 'shared' && !needsCode && (
            <Field
              label="Email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={loading}
            />
          )}
          <label className={`block ${needsCode ? 'hidden' : ''}`}>
            <span className="mb-1 block font-mono text-micro font-bold uppercase tracking-wider text-zinc-500">
              {claim ? 'Sandi baru (minimal 10 karakter)' : variant === 'shared' ? 'Password' : 'Sandi'}
            </span>
            <div className="relative">
              <LockKeyhole className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-500" />
              <input
                type="password"
                name="password"
                autoComplete={claim ? 'new-password' : 'current-password'}
                required={!needsCode}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={!configured || loading}
                placeholder="••••••••••••"
                className="w-full rounded-sm border border-zinc-300 bg-zinc-50 py-2 pl-8 pr-3 text-xs text-zinc-900 placeholder:text-zinc-500 focus:border-orange-600 focus:outline-none disabled:opacity-50"
              />
            </div>
          </label>

          {error && (
            <p className="rounded-sm border border-red-200 bg-red-50 px-2.5 py-2 text-meta font-semibold text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={!configured || loading}
            className="kss-btn-primary h-10 w-full disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            <span>{loading ? 'Memeriksa…' : needsCode ? 'Verifikasi' : claim ? 'Buat akun pemilik' : 'Masuk'}</span>
          </button>
        </form>

        <p className="mt-4 text-center font-mono text-micro text-zinc-500">
          KSS Komputer · akses terbatas
        </p>
      </div>
    </div>
  );
}
