import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { InvoiceDocument } from '@/components/invoice/InvoiceDocument';
import { PrintButton } from '@/components/invoice/PrintButton';
import { publicInvoice } from '@/lib/dal/invoices';

export const metadata: Metadata = { title: 'Invoice — KSS Komputer', robots: { index: false, follow: false } };

type Props = { params: Promise<{ token: string }> };

async function Invoice({ params }: Props) {
  const invoice = await publicInvoice((await params).token);
  if (!invoice) notFound();
  return (
    <div data-invoice-public className="space-y-4">
      <div data-print-hide className="flex justify-end">
        <PrintButton />
      </div>
      <InvoiceDocument invoice={invoice} />
    </div>
  );
}

export default function PublicInvoicePage(props: Props) {
  return (
    <div data-print-page className="mx-auto w-full max-w-3xl px-4 py-6">
      <Suspense fallback={<div role="status" className="h-96 animate-pulse rounded-lg bg-paper-deep text-transparent">Memuat</div>}>
        <Invoice {...props} />
      </Suspense>
    </div>
  );
}
