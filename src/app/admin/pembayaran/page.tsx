import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { AdminPage } from '@/components/admin/AdminPage';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { EmptyState } from '@/components/ui/EmptyState';
import { Price } from '@/components/ui/Price';
import { listPaymentsToReview, requireSales, salesStored } from '@/lib/dal/sales';
import { VerifyForm } from '../pesanan/OrderForms';

export const metadata: Metadata = { title: 'Pembayaran — Admin KSS', robots: { index: false, follow: false } };

async function Queue() {
  await requireSales();
  if (!salesStored()) return <StorageOffNotice reason="Penyimpanan belum aktif, jadi belum ada bukti transfer." />;
  const { items, canVerify } = await listPaymentsToReview();
  if (items.length === 0) {
    return <EmptyState title="Tidak ada bukti menunggu" description="Bukti transfer baru muncul di sini." />;
  }
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(({ payment, order, customerName }) => (
        <li key={payment.id} data-review={order.code} className="overflow-hidden rounded-lg border border-line bg-white">
          {canVerify && (
            <a href={`/api/payments/proof/${payment.id}`} target="_blank" rel="noopener noreferrer" className="block bg-paper-deep">
              {/* eslint-disable-next-line @next/next/no-img-element -- berkas privat, tidak boleh lewat pengoptimal gambar */}
              <img src={`/api/payments/proof/${payment.id}`} alt={`Bukti transfer pesanan ${order.code}`} className="aspect-[4/3] w-full object-contain" />
            </a>
          )}
          <div className="space-y-3 p-4">
            <div>
              <p className="kss-label text-ink-soft">Cocokkan nominal di mutasi</p>
              <Price value={payment.amountIdr} className="text-2xl text-ink" />
              <p className="text-meta text-ink-soft">
                Total pesanan <Price value={order.totalIdr} /> + kode unik
              </p>
            </div>
            <p className="text-body-sm text-ink">
              <Link href={`/admin/pesanan/${order.code}`} className="kss-link kss-code">
                {order.code}
              </Link>{' '}
              · {customerName}
            </p>
            {canVerify && <VerifyForm paymentId={payment.id} />}
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function AdminPaymentsPage() {
  return (
    <AdminPage title="Pembayaran" description="Periksa bukti transfer, lalu setujui atau tolak.">
      <p className="mb-4 text-body-sm">
        <Link href="/admin/pembayaran/rekonsiliasi" className="kss-link">
          Rekonsiliasi gateway
        </Link>
      </p>
      <Queue />
    </AdminPage>
  );
}
