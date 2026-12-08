import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { AdminPage } from '@/components/admin/AdminPage';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { INVOICE_STATUS } from '@/components/invoice/InvoiceDocument';
import { EmptyState } from '@/components/ui/EmptyState';
import { Price } from '@/components/ui/Price';
import { StatusPill } from '@/components/ui/StatusPill';
import { listInvoicesForAdmin } from '@/lib/dal/invoices';
import { requireSales, salesStored } from '@/lib/dal/sales';
import { invoiceSlug } from '@/lib/invoices/numbering';

export const metadata: Metadata = { title: 'Invoice — Admin KSS', robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ status?: string; hal?: string }> };

const FILTERS = ['paid', 'issued', 'void'] as const;

const date = (value: Date) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' }).format(value);

async function Invoices({ searchParams }: Props) {
  await requireSales();
  if (!salesStored()) return <StorageOffNotice reason="Penyimpanan belum aktif, jadi belum ada invoice." />;
  const params = await searchParams;
  const status = FILTERS.find((value) => value === params.status);
  const result = await listInvoicesForAdmin(status, Number(params.hal) || 1);
  const pages = Math.max(1, Math.ceil(result.total / result.pageSize));
  const query = (page: number) => `/admin/invoice?${new URLSearchParams({ ...(status ? { status } : {}), hal: String(page) })}`;

  return (
    <>
      <nav aria-label="Saring status" className="mb-4 flex flex-wrap gap-2">
        {[undefined, ...FILTERS].map((value) => (
          <Link
            key={value ?? 'semua'}
            href={value ? `/admin/invoice?status=${value}` : '/admin/invoice'}
            className={`kss-chip ${value === status ? 'kss-chip-active' : ''}`}
          >
            {value ? INVOICE_STATUS[value][0] : 'Semua'}
          </Link>
        ))}
      </nav>
      {result.items.length === 0 ? (
        <EmptyState title="Belum ada invoice" description="Invoice terbit otomatis saat pesanan lunas." />
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-white">
          {result.items.map((invoice) => (
            <li key={invoice.number}>
              <Link href={`/admin/invoice/${invoiceSlug(invoice.number)}`} className="flex items-center gap-3 p-4 hover:bg-paper-deep">
                <span className="min-w-0 flex-1">
                  <span className="kss-code block break-all text-body-sm font-semibold text-ink">{invoice.number}</span>
                  <span className="block text-meta text-ink-soft">
                    {invoice.buyerName} · {date(invoice.issuedAt)}
                  </span>
                  <span className="mt-1 inline-block">
                    <StatusPill tone={INVOICE_STATUS[invoice.status][1]}>{INVOICE_STATUS[invoice.status][0]}</StatusPill>
                  </span>
                </span>
                <Price value={invoice.totalIdr} className="text-body-sm" />
                <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-zinc-500" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && (
        <p className="mt-3 flex items-center gap-3 text-body-sm">
          {result.page > 1 && (
            <Link href={query(result.page - 1)} className="kss-link">
              Sebelumnya
            </Link>
          )}
          <span className="kss-num">
            {result.page}/{pages}
          </span>
          {result.page < pages && (
            <Link href={query(result.page + 1)} className="kss-link">
              Berikutnya
            </Link>
          )}
        </p>
      )}
    </>
  );
}

export default function AdminInvoicesPage(props: Props) {
  return (
    <AdminPage title="Invoice" description="Cetak, kirim tautan, atau batalkan invoice.">
      <Invoices {...props} />
    </AdminPage>
  );
}
