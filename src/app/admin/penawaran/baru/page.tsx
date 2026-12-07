import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { AdminPage } from '@/components/admin/AdminPage';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { getQuoteFormOptions, quotesEnabled } from '@/lib/dal/quotes';
import { requireSales } from '@/lib/dal/sales';
import { NewQuoteForm } from '../QuoteForms';

export const metadata: Metadata = { title: 'Penawaran baru — Admin KSS', robots: { index: false, follow: false } };

async function Create() {
  await requireSales('sales.write');
  if (!quotesEnabled()) return <StorageOffNotice reason="Penyimpanan belum aktif, jadi penawaran belum bisa dibuat." />;
  return (
    <>
      <p className="mb-4 text-body-sm">
        <Link href="/admin/penawaran" className="kss-link">
          Semua penawaran
        </Link>
      </p>
      <NewQuoteForm options={await getQuoteFormOptions()} />
    </>
  );
}

export default function NewQuotePage() {
  return (
    <AdminPage title="Penawaran baru" description="Paket, produk Toko, dan jasa memakai harga katalog. Rakitan custom hanya total plus daftar komponen tanpa harga satuan.">
      <Create />
    </AdminPage>
  );
}
