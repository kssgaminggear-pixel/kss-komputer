import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight, Plus } from 'lucide-react';
import { AdminPage } from '@/components/admin/AdminPage';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { EmptyState } from '@/components/ui/EmptyState';
import { Price } from '@/components/ui/Price';
import { StatusPill } from '@/components/ui/StatusPill';
import { can, requireAdmin } from '@/lib/dal/admin';
import { listQuotesForAdmin, quotesEnabled } from '@/lib/dal/quotes';
import { requireSales } from '@/lib/dal/sales';
import { QUOTE_STATUSES, QUOTE_STATUS_LABEL, QUOTE_STATUS_TONE } from '@/lib/quotes/labels';

export const metadata: Metadata = { title: 'Penawaran — Admin KSS', robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ status?: string; hal?: string }> };

const date = (value: Date) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' }).format(value);

async function Quotes({ searchParams }: Props) {
  await requireSales();
  if (!quotesEnabled()) {
    return <StorageOffNotice reason="Penyimpanan belum aktif, jadi penawaran belum bisa dibuat dan tautan penawaran belum terbuka." />;
  }
  const user = await requireAdmin();
  const params = await searchParams;
  const status = QUOTE_STATUSES.find((value) => value === params.status);
  const result = await listQuotesForAdmin(status, Number(params.hal) || 1);
  const pages = Math.max(1, Math.ceil(result.total / result.pageSize));
  const query = (page: number) => `/admin/penawaran?${new URLSearchParams({ ...(status ? { status } : {}), hal: String(page) })}`;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <nav aria-label="Saring status" className="flex flex-wrap gap-2">
          {[undefined, ...QUOTE_STATUSES].map((value) => (
            <Link
              key={value ?? 'semua'}
              href={value ? `/admin/penawaran?status=${value}` : '/admin/penawaran'}
              className={`kss-chip ${value === status ? 'kss-chip-active' : ''}`}
            >
              {value ? QUOTE_STATUS_LABEL[value] : 'Semua'}
            </Link>
          ))}
        </nav>
        {can(user, 'sales.write') && (
          <Link href="/admin/penawaran/baru" className="kss-btn-primary ml-auto h-10">
            <Plus aria-hidden className="h-4 w-4" />
            Penawaran baru
          </Link>
        )}
      </div>
      {result.items.length === 0 ? (
        <EmptyState title="Belum ada penawaran" description="Penawaran yang dibuat di sini muncul sebagai draf, lalu dikirim lewat tautan." />
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-white">
          {result.items.map((quote) => (
            <li key={quote.code}>
              <Link href={`/admin/penawaran/${quote.code}`} className="flex items-center gap-3 p-4 hover:bg-paper-deep">
                <span className="min-w-0 flex-1">
                  <span className="kss-code block text-body-sm font-semibold text-ink">{quote.code}</span>
                  <span className="block text-meta text-ink-soft">
                    {quote.customerName} · berlaku sampai {date(quote.validUntil)}
                  </span>
                  <span className="mt-1 inline-block" data-quote-status={quote.status}>
                    <StatusPill tone={QUOTE_STATUS_TONE[quote.status]}>{QUOTE_STATUS_LABEL[quote.status]}</StatusPill>
                  </span>
                </span>
                <Price value={quote.totalIdr} className="text-body-sm text-ink" />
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

export default function AdminQuotesPage(props: Props) {
  return (
    <AdminPage title="Penawaran" description="Buat penawaran, kirim tautannya lewat WhatsApp, lalu ubah jadi pesanan saat pelanggan setuju.">
      <Quotes {...props} />
    </AdminPage>
  );
}
