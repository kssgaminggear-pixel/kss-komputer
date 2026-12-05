import React from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AdminPage } from '@/components/admin/AdminPage';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { accountsEnabled } from '@/lib/auth/accounts-enabled';
import { can, requireAdmin } from '@/lib/dal/admin';
import { ResetLinkForm } from './ResetLinkForm';

export const metadata: Metadata = { title: 'Pelanggan — Admin KSS', robots: { index: false, follow: false } };

async function Customers() {
  const user = await requireAdmin();
  if (!can(user, 'customers.contact')) redirect('/admin');
  return accountsEnabled() ? <ResetLinkForm /> : <StorageOffNotice reason="Akun pelanggan belum aktif di server ini." />;
}

export default function AdminCustomersPage() {
  return (
    <AdminPage title="Pelanggan" description="Buat tautan atur sandi untuk pelanggan yang lupa, lalu kirim lewat WhatsApp.">
      <Customers />
    </AdminPage>
  );
}
