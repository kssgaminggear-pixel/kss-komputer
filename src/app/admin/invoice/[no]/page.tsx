import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { InvoiceDocument } from '@/components/invoice/InvoiceDocument';
import { PrintButton } from '@/components/invoice/PrintButton';
import { getInvoiceForAdmin } from '@/lib/dal/invoices';
import { requireSales, salesStored } from '@/lib/dal/sales';
import { LinkForm, VoidForm } from '../InvoiceForms';

export const metadata: Metadata = { title: 'Detail invoice — Admin KSS', robots: { index: false, follow: false } };

type Props = { params: Promise<{ no: string }> };

const PANEL = 'rounded-lg border border-line bg-white p-4';

async function Detail({ params }: Props) {
  await requireSales();
  if (!salesStored()) return <StorageOffNotice reason="Penyimpanan belum aktif." />;
  const detail = await getInvoiceForAdmin((await params).no);
  if (!detail) notFound();
  const { invoice, voidReason, hasPublicLink, buyerPhone, canWrite, canVoid } = detail;

  return (
    <div data-print-page className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
      <div className="min-w-0">
        <InvoiceDocument invoice={invoice} />
      </div>
      <aside data-print-hide className="space-y-4">
        <PrintButton />
        <Link href={`/admin/pesanan/${invoice.orderCode}`} className="kss-link block text-body-sm">
          Lihat pesanan {invoice.orderCode}
        </Link>
        {voidReason && <p className={`${PANEL} text-body-sm text-ink`}>Dibatalkan: {voidReason}</p>}
        {canWrite && (
          <section aria-label="Tautan publik" className={PANEL}>
            <LinkForm number={invoice.number} hasLink={hasPublicLink} phone={buyerPhone} />
          </section>
        )}
        {canVoid && invoice.status !== 'void' && (
          <section className={PANEL}>
            <VoidForm number={invoice.number} />
          </section>
        )}
      </aside>
    </div>
  );
}

export default function AdminInvoicePage(props: Props) {
  return (
    <div data-print-page className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
      <h1 data-print-hide className="mb-5 font-display text-h2 font-extrabold tracking-tight text-ink">
        Detail invoice
      </h1>
      <Suspense fallback={<div role="status" className="h-64 animate-pulse rounded-lg bg-paper-deep text-transparent">Memuat</div>}>
        <Detail {...props} />
      </Suspense>
    </div>
  );
}
