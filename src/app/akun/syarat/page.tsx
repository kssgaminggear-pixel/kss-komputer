import React from 'react';
import Link from 'next/link';
import { EmptyState } from '@/components/ui/EmptyState';
import { AccountPage } from '../_components/AccountPage';

/** Penampung sampai teks legal disetujui pemilik; sengaja tanpa isi hukum. */
export default function TermsPlaceholderPage() {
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
