import React from 'react';
import type { Metadata } from 'next';
import { AdminPage } from '@/components/admin/AdminPage';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { getBankSettings } from '@/lib/dal/sales';
import { BankForm } from './BankForm';

export const metadata: Metadata = { title: 'Pengaturan — Admin KSS', robots: { index: false, follow: false } };

async function Settings() {
  const { bank, stored, checkoutOn } = await getBankSettings();
  if (!stored) return <StorageOffNotice reason="Penyimpanan belum aktif, jadi rekening belum bisa diisi." />;
  return (
    <section aria-label="Rekening transfer" className="max-w-md rounded-lg border border-line bg-white p-5">
      <h2 className="text-title text-ink">Rekening transfer</h2>
      <p className="mb-4 mt-1 text-body-sm text-ink-soft">
        {bank ? 'Transfer bank aktif.' : 'Kosong: transfer bank tidak ditawarkan.'} Isi rekening atas nama usaha dan periksa lagi sebelum
        menyimpan.{!checkoutOn && ' Akun dan checkout belum dibuka di server ini.'}
      </p>
      <BankForm bank={bank} />
    </section>
  );
}

export default function AdminSettingsPage() {
  return (
    <AdminPage title="Pengaturan" description="Tujuan transfer yang dilihat pelanggan saat membayar.">
      <Settings />
    </AdminPage>
  );
}
