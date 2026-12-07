import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Clock, MessageCircle } from 'lucide-react';
import { LineThumb } from '@/components/cart/CartLines';
import { PageShell } from '@/components/ui/PageShell';
import { Price } from '@/components/ui/Price';
import { StatusPill } from '@/components/ui/StatusPill';
import { waUrl } from '@/lib/contact';
import { getContent } from '@/lib/content/get';
import { viewPublicQuote } from '@/lib/dal/quotes';
import { KIND_LABEL, QUOTE_STATUS_LABEL, QUOTE_STATUS_TONE } from '@/lib/quotes/labels';
import { QuoteDecision } from './QuoteDecision';

export const metadata: Metadata = {
  title: 'Penawaran — KSS Komputer',
  robots: { index: false, follow: false },
  // Kode ada di alamat; jangan ikut terkirim sebagai referrer.
  referrer: 'no-referrer',
};

type Props = { params: Promise<{ code: string }> };

const date = (value: Date) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(value);

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

async function Quote({ params }: Props) {
  const view = await viewPublicQuote((await params).code);
  if (!view) notFound();
  const { quote, open, needsLogin, signedIn, wrongAccount } = view;
  const contact = await getContent('site.contact');

  return (
    <div className="mx-auto max-w-3xl space-y-4" data-quote-public data-quote-status={quote.status}>
      <header className="rounded-lg bg-block-butter p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill tone={QUOTE_STATUS_TONE[quote.status]}>{QUOTE_STATUS_LABEL[quote.status]}</StatusPill>
          <span className="kss-num text-meta text-ink-soft">{quote.code}</span>
        </div>
        <h1 className="mt-2 font-display text-h2 font-extrabold tracking-tight text-ink">Penawaran untuk {firstName(quote.customerName)}</h1>
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-body-sm text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <Clock aria-hidden className="h-3.5 w-3.5" />
            Berlaku sampai {date(quote.validUntil)}
          </span>
          {quote.phoneWaLast4 && <span className="kss-num">WhatsApp ••••{quote.phoneWaLast4}</span>}
        </p>
      </header>

      <ul className="divide-y divide-line rounded-lg border border-line bg-white">
        {quote.items.map((item, index) => (
          <li key={index} className="space-y-2 p-4">
            <div className="flex items-center gap-3">
              <LineThumb src={item.image} kind={item.kind} />
              <span className="min-w-0 flex-1">
                <span className="block text-body-sm font-semibold text-ink">{item.name}</span>
                <span className="block text-meta text-ink-soft">
                  {item.kind === 'paket' && !item.refId ? 'Rakitan custom' : KIND_LABEL[item.kind]}
                  {item.qty > 1 && ` · ${item.qty}x`}
                </span>
              </span>
              <Price value={item.priceIdr * item.qty} className="text-body-sm text-ink" />
            </div>
            {item.components && (
              <ul className="flex flex-wrap gap-1.5" aria-label="Komponen rakitan">
                {item.components.map((part) => (
                  <li key={part} className="kss-tag kss-tag-neutral">
                    {part}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>

      <div className="flex items-baseline justify-between rounded-lg border border-line bg-white p-4">
        <span className="font-semibold text-ink">Total</span>
        <span data-quote-total>
          <Price value={quote.totalIdr} className="text-title text-ink" />
        </span>
      </div>

      {quote.notes && <p className="rounded-lg border border-line bg-white p-4 text-body-sm text-ink-soft">{quote.notes}</p>}

      {open ? (
        <QuoteDecision code={quote.code} needsLogin={needsLogin} signedIn={signedIn} wrongAccount={wrongAccount} />
      ) : (
        <p className="rounded-lg border border-line bg-white p-4 text-body-sm text-ink-soft" data-quote-closed>
          {quote.status === 'accepted' && 'Penawaran ini sudah disetujui dan menjadi pesanan.'}
          {quote.status === 'rejected' && 'Penawaran ini sudah ditolak.'}
          {quote.status === 'expired' && 'Masa berlaku penawaran ini sudah habis. Hubungi kami untuk penawaran baru.'}
        </p>
      )}

      <a href={waUrl(contact)} target="_blank" rel="noopener noreferrer" className="kss-btn-dark h-11 w-full sm:w-auto">
        <MessageCircle aria-hidden className="h-4 w-4" />
        Tanya admin lewat WhatsApp
      </a>
    </div>
  );
}

export default function PublicQuotePage(props: Props) {
  return (
    <PageShell>
      <div className="kss-container py-6 lg:py-10">
        <Suspense fallback={<div role="status" className="h-96 animate-pulse rounded-lg bg-paper-deep text-transparent">Memuat</div>}>
          <Quote {...props} />
        </Suspense>
      </div>
    </PageShell>
  );
}
