import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { EmptyState } from '@/components/ui/EmptyState';
import { getContent } from '@/lib/content/get';
import { AccountPage } from '../_components/AccountPage';

/** Penampung sampai teks legal disetujui pemilik; sengaja tanpa isi hukum. */
export default async function TermsPlaceholderPage() {
  // Setelah pemilik menerbitkan Syarat atau Privasi, tautan lama menuju isinya.
  for (const slug of ['syarat', 'privasi'] as const) {
    if ((await getContent(`page.policy.${slug}`)).body.trim()) redirect(`/kebijakan/${slug}`);
  }
  return (
    <AccountPage>
      <EmptyState
        title="Syarat dan Privasi segera terbit"
        description="Dokumennya sedang disiapkan."
        action={
          <Link href="/akun/daftar" className="kss-btn-outline">
            Kembali ke pendaftaran
          </Link>
        }
      />
    </AccountPage>
  );
}
