import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { AdminPage } from '@/components/admin/AdminPage';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { getInvoiceSettings } from '@/lib/dal/invoices';
import { getBankSettings } from '@/lib/dal/sales';
import { gatewayStatuses } from '@/lib/payments';
import { BankForm } from './BankForm';
import { InvoiceSettingsForm } from './InvoiceSettingsForm';

export const metadata: Metadata = { title: 'Pengaturan — Admin KSS', robots: { index: false, follow: false } };

async function Settings() {
  const { bank, stored, checkoutOn } = await getBankSettings();
  if (!stored) return <StorageOffNotice reason="Penyimpanan belum aktif, jadi rekening belum bisa diisi." />;
  const invoice = await getInvoiceSettings();
  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
    <section aria-label="Rekening transfer" className="max-w-md rounded-lg border border-line bg-white p-5">
      <h2 className="text-title text-ink">Rekening transfer</h2>
      <p className="mb-4 mt-1 text-body-sm text-ink-soft">
        {bank ? 'Transfer bank aktif.' : 'Kosong: transfer bank tidak ditawarkan.'} Isi rekening atas nama usaha dan periksa lagi sebelum
        menyimpan.{!checkoutOn && ' Akun dan checkout belum dibuka di server ini.'}
      </p>
      <BankForm bank={bank} />
    </section>
    <section aria-label="Gateway pembayaran" className="max-w-md rounded-lg border border-line bg-white p-5">
      <h2 className="text-title text-ink">Gateway pembayaran</h2>
      <p className="mb-3 mt-1 text-body-sm text-ink-soft">
        Diatur lewat variabel lingkungan di server, bukan di sini. Tanpa env lengkap, metodenya tidak tampil di checkout.
      </p>
      <ul className="divide-y divide-line text-body-sm">
        {gatewayStatuses().map((gateway) => (
          <li key={gateway.id} data-gateway={gateway.id} data-state={gateway.state} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
            <span className="font-semibold text-ink">{gateway.name}</span>
            <span className="text-ink-soft">
              {gateway.state === 'active'
                ? gateway.sandbox
                  ? 'Aktif (sandbox)'
                  : 'Aktif'
                : gateway.state === 'partial'
                  ? `Belum lengkap: ${gateway.missing.join(', ')}`
                  : 'Belum dikonfigurasi'}
            </span>
          </li>
        ))}
      </ul>
      <Link href="/admin/pembayaran/rekonsiliasi" className="kss-link mt-3 inline-block text-body-sm">
        Rekonsiliasi pembayaran
      </Link>
    </section>
    <section aria-label="Pengaturan invoice" className="max-w-md rounded-lg border border-line bg-white p-5">
      <h2 className="text-title text-ink">Invoice</h2>
      <p className="mb-4 mt-1 text-body-sm text-ink-soft">
        {invoice.sellerName && invoice.sellerAddress ? '' : 'Nama dan alamat penjual belum diisi. '}
        Kolom kosong tidak dicetak. Invoice yang sudah terbit tidak berubah.
      </p>
      <InvoiceSettingsForm settings={invoice} />
    </section>
    </div>
  );
}

export default function AdminSettingsPage() {
  return (
    <AdminPage title="Pengaturan" description="Rekening transfer dan isi invoice.">
      <Settings />
    </AdminPage>
  );
}
