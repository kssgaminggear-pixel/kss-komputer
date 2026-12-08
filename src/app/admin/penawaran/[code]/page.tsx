import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MessageCircle } from 'lucide-react';
import { AdminPage } from '@/components/admin/AdminPage';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { Price } from '@/components/ui/Price';
import { StatusPill } from '@/components/ui/StatusPill';
import { getQuoteForAdmin, quotesEnabled } from '@/lib/dal/quotes';
import { requireSales } from '@/lib/dal/sales';
import { KIND_LABEL, QUOTE_STATUS_LABEL, QUOTE_STATUS_TONE } from '@/lib/quotes/labels';
import { linkOrigin } from '@/app/akun/request';
import { QuoteActions } from '../QuoteForms';

export const metadata: Metadata = { title: 'Detail penawaran — Admin KSS', robots: { index: false, follow: false } };

type Props = { params: Promise<{ code: string }> };

const dateTime = (date: Date) =>
  `${new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(date)} WIB`;

const PANEL = 'rounded-lg border border-line bg-white p-4';

async function Detail({ params }: Props) {
  await requireSales();
  if (!quotesEnabled()) return <StorageOffNotice reason="Penyimpanan belum aktif." />;
  const detail = await getQuoteForAdmin((await params).code, await linkOrigin());
  if (!detail) notFound();
  const { quote, phoneWa, link, waUrl, canWrite, linkedAccount } = detail;
  const shareable = quote.status !== 'draft' && quote.status !== 'cancelled';

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="kss-code text-title text-ink">{quote.code}</h2>
          <span data-quote-status={quote.status}>
            <StatusPill tone={QUOTE_STATUS_TONE[quote.status]}>{QUOTE_STATUS_LABEL[quote.status]}</StatusPill>
          </span>
          <Link href="/admin/penawaran" className="kss-link ml-auto text-body-sm">
            Semua penawaran
          </Link>
        </div>

        <section aria-label="Pelanggan" className={`${PANEL} space-y-1 text-body-sm text-ink`}>
          <p className="font-semibold">{quote.customerName}</p>
          <p className="kss-num text-ink-soft">{phoneWa ?? (quote.phoneWaLast4 ? `••••${quote.phoneWaLast4}` : 'Tanpa nomor WhatsApp')}</p>
          <p className="text-meta text-ink-soft">{linkedAccount ? 'Tertaut ke akun pelanggan.' : 'Belum tertaut ke akun.'}</p>
          <p className="text-meta text-ink-soft">
            Berlaku sampai {dateTime(quote.validUntil)}
            {quote.sentAt && ` · dikirim ${dateTime(quote.sentAt)}`}
            {quote.viewedAt && ` · dilihat ${dateTime(quote.viewedAt)}`}
            {quote.decidedAt && ` · diputuskan ${dateTime(quote.decidedAt)}`}
          </p>
          {quote.notes && <p className="text-ink-soft">Catatan: {quote.notes}</p>}
        </section>

        <section aria-label="Isi penawaran" className={PANEL}>
          <ul className="divide-y divide-line">
            {quote.items.map((item, index) => (
              <li key={index} className="space-y-1 py-3 first:pt-0 last:pb-0">
                <div className="flex items-baseline gap-3">
                  <span className="min-w-0 flex-1">
                    <span className="block text-body-sm font-semibold text-ink">{item.name}</span>
                    <span className="block text-meta text-ink-soft">
                      {item.kind === 'paket' && !item.refId ? 'Rakitan custom' : KIND_LABEL[item.kind]} · {item.qty}x
                    </span>
                  </span>
                  <Price value={item.priceIdr * item.qty} className="text-body-sm text-ink" />
                </div>
                {item.components && (
                  <ul className="list-inside list-disc text-meta text-ink-soft">
                    {item.components.map((part) => (
                      <li key={part}>{part}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-3 flex items-baseline justify-between border-t border-line pt-3 font-semibold text-ink">
            <span>Total</span>
            <Price value={quote.totalIdr} className="text-title" />
          </p>
        </section>
      </div>

      <aside className="space-y-4">
        {shareable && (
          <section aria-label="Tautan" className={`${PANEL} space-y-2`}>
            <h3 className="text-body font-semibold text-ink">Tautan untuk pelanggan</h3>
            <input readOnly value={link} aria-label="Tautan penawaran" className="kss-input kss-num w-full" />
            {waUrl && (
              <a href={waUrl} target="_blank" rel="noopener noreferrer" className="kss-btn-wa h-10 w-full">
                <MessageCircle aria-hidden className="h-4 w-4" />
                Kirim lewat WhatsApp
              </a>
            )}
          </section>
        )}
        {quote.orderCode && (
          <section aria-label="Pesanan" className={PANEL}>
            <p className="text-body-sm text-ink">
              Menjadi pesanan{' '}
              <Link href={`/admin/pesanan/${quote.orderCode}`} className="kss-link kss-code">
                {quote.orderCode}
              </Link>
            </p>
          </section>
        )}
        {canWrite && quote.status !== 'accepted' && quote.status !== 'rejected' && (
          <section aria-label="Tindakan" className={PANEL}>
            <QuoteActions code={quote.code} canSend={quote.status === 'draft'} canCancel={quote.status !== 'cancelled'} />
          </section>
        )}
      </aside>
    </div>
  );
}

export default function AdminQuotePage(props: Props) {
  return (
    <AdminPage title="Detail penawaran">
      <Detail {...props} />
    </AdminPage>
  );
}
