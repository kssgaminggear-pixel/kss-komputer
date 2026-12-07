import React from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { MessageCircle } from 'lucide-react';
import { ForgotForm } from '@/components/account/AuthForms';
import { emailChannel } from '@/lib/email';
import { waUrl } from '@/lib/contact';
import { getContent } from '@/lib/content/get';
import { fillWa } from '@/lib/content/wa';
import { AccountPage, AuthPanel } from '../_components/AccountPage';

async function Forgot() {
  // Ketersediaan email dibaca saat permintaan, bukan saat build.
  await connection();
  const channel = emailChannel();
  const [contact, wa] = await Promise.all([getContent('site.contact'), getContent('site.wa')]);
  return (
    <AuthPanel title="Lupa sandi">
      <p className="mb-3 text-body-sm text-ink-soft">
        {channel ? 'Isi nomor atau email akun Anda.' : 'Hubungi admin lewat WhatsApp untuk menerima tautan atur sandi.'}
      </p>
      {channel && <ForgotForm />}
      <a
        href={waUrl(contact, fillWa(wa.forgotPassword))}
        target="_blank"
        rel="noopener noreferrer"
        className="kss-btn-wa mt-3 h-11 w-full"
      >
        <MessageCircle aria-hidden className="h-4 w-4" />
        Hubungi admin
      </a>
      <p className="mt-3 text-body-sm">
        <Link href="/akun/masuk" className="kss-link">
          Kembali ke masuk
        </Link>
      </p>
    </AuthPanel>
  );
}

export default function ForgotPasswordPage() {
  return (
    <AccountPage>
      <Forgot />
    </AccountPage>
  );
}
