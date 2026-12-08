import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AccountPage, Visual } from '@/app/akun/_components/AccountPage';
import { Price } from '@/components/ui/Price';
import { requireCustomer } from '@/lib/dal/customer';
import { gatewayPaymentStatus, settleOverdueOrders } from '@/lib/dal/orders';
import type { PaymentStatus } from '@/lib/data/repos/types';
import { AutoRefresh } from './AutoRefresh';

export const metadata: Metadata = { title: 'Status pembayaran — KSS Komputer', robots: { index: false, follow: false } };

type Props = { params: Promise<{ id: string }> };

const COPY: Record<PaymentStatus, { title: string; note: string }> = {
  pending: { title: 'Menunggu konfirmasi', note: 'Selesaikan pembayaran di halaman penyedia. Status di sini diperbarui otomatis setelah pembayaran terkonfirmasi.' },
  review: { title: 'Sedang diperiksa', note: 'Pembayaran sedang diperiksa admin.' },
  paid: { title: 'Pembayaran diterima', note: 'Terima kasih. Invoice tersedia di halaman pesanan.' },
  failed: { title: 'Pembayaran tidak berhasil', note: 'Pesanan masih bisa dibayar. Buka pesanan dan pilih cara bayar lagi.' },
  expired: { title: 'Waktu bayar habis', note: 'Buka pesanan untuk melihat statusnya atau pilih cara bayar lagi.' },
  refunded: { title: 'Pembayaran dikembalikan', note: 'Dana dikembalikan oleh penyedia pembayaran.' },
};

/**
 * Halaman kembali dari penyedia. Hanya membaca status dari database; parameter di alamat
 * (mis. `?status=success`) tidak dipercaya dan tidak dibaca.
 */
async function Status({ params }: Props) {
  const customer = await requireCustomer('/akun/pesanan');
  await settleOverdueOrders();
  const found = await gatewayPaymentStatus(customer.id, (await params).id);
  if (!found) notFound();
  const { payment, order, resumeUrl } = found;
  const copy = COPY[payment.status];

  return (
    <div className="mx-auto max-w-md space-y-4">
      <Visual />
      <section data-payment-status={payment.status} className="space-y-3 rounded-lg border border-line bg-white p-5">
        <p className="kss-label text-ink-soft">Pesanan</p>
        <h1 className="kss-code text-title text-ink">{order.code}</h1>
        <Price value={payment.amountIdr} className="text-3xl text-ink" />
        <p role="status" className="text-body font-semibold text-ink">
          {copy.title}
        </p>
        <p className="text-body-sm text-ink-soft">{copy.note}</p>
        {payment.status === 'pending' && <AutoRefresh />}
        {resumeUrl && (
          <a href={resumeUrl} rel="noopener noreferrer" className="kss-btn-primary h-11 w-full">
            Buka halaman pembayaran
          </a>
        )}
        <Link href={`/akun/pesanan/${order.code}`} className={`${resumeUrl ? 'kss-btn-outline' : 'kss-btn-primary'} h-11 w-full`}>
          Lihat pesanan
        </Link>
      </section>
    </div>
  );
}

export default function PaymentStatusPage(props: Props) {
  return (
    <AccountPage>
      <Status {...props} />
    </AccountPage>
  );
}
