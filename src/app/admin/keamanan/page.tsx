import React from 'react';
import type { Metadata } from 'next';
import { AdminPage } from '@/components/admin/AdminPage';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { beginTotpEnrollment, getSecurityView } from '@/lib/dal/team';
import { SecurityPanel } from './SecurityPanel';

export const metadata: Metadata = { title: 'Keamanan akun — Admin KSS', robots: { index: false, follow: false } };

async function Security() {
  const view = await getSecurityView();
  if (!view.storage) {
    return <StorageOffNotice reason="Mode sandi bersama tidak punya akun per orang, jadi 2FA belum tersedia." />;
  }
  const enroll = view.totpEnabled ? null : await beginTotpEnrollment();
  return <SecurityPanel enrolled={view.totpEnabled} backupLeft={view.backupLeft} required={view.required} enroll={enroll} />;
}

export default function AdminSecurityPage() {
  return (
    <AdminPage title="Keamanan akun" description="Verifikasi dua langkah dengan aplikasi autentikator dan pencabutan sesi.">
      <Security />
    </AdminPage>
  );
}