import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { InvoiceDocument } from '@/components/invoice/InvoiceDocument';
import { PrintButton } from '@/components/invoice/PrintButton';
import { requireCustomer } from '@/lib/dal/customer';
import { customerInvoice } from '@/lib/dal/invoices';
import { AccountPage } from '../../../_components/AccountPage';

export const metadata: Metadata = { title: 'Invoice — KSS Komputer', robots: { index: false, follow: false } };

type Props = { params: Promise<{ code: string }> };

async function Invoice({ params }: Props) {
  const { code } = await params;
  const customer = await requireCustomer('/akun/pesanan');
  const invoice = await customerInvoice(customer.id, code);
  if (!invoice) notFound();
  return (
    <div data-print-page className="mx-auto max-w-3xl space-y-4">
      <div data-print-hide className="flex flex-wrap items-center justify-between gap-3">
        <Link href={`/akun/pesanan/${invoice.orderCode}`} className="kss-link text-body-sm">
          Kembali ke pesanan
        </Link>
        <PrintButton />
      </div>
      <h1 className="sr-only">Invoice {invoice.number}</h1>
      <InvoiceDocument invoice={invoice} />
    </div>
  );
}

export default function CustomerInvoicePage(props: Props) {
  return (
    <AccountPage>
      <Invoice {...props} />
    </AccountPage>
  );
}
