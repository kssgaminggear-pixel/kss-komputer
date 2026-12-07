import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { TicketTimeline } from '@/components/service/TicketTimeline';
import { EmptyState } from '@/components/ui/EmptyState';
import { Price } from '@/components/ui/Price';
import { StatusPill } from '@/components/ui/StatusPill';
import { SERVICE_CANCELLED_STAGE } from '@/lib/constants';
import { getContent } from '@/lib/content/get';
import { stageLabel } from '@/lib/content/labels';
import { listMyTickets } from '@/lib/dal/tickets';
import { AccountPage } from '../_components/AccountPage';
import { AccountTabs } from '../_components/AccountTabs';

export const metadata: Metadata = { title: 'Servis saya — KSS Komputer', robots: { index: false, follow: false } };

const date = (value: Date) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' }).format(value);

async function Tickets() {
  const [tickets, labels] = await Promise.all([listMyTickets(), getContent('site.labels')]);
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-4 font-display text-h2 font-extrabold tracking-tight text-ink">Servis saya</h1>
      <AccountTabs current="/akun/servis" />
      {tickets.length === 0 ? (
        <EmptyState
          title="Belum ada tiket servis di akun ini"
          description="Tiket dari booking saat Anda masuk akan tampil di sini. Tiket lain bisa dicek dengan kode servis."
          action={
            <Link href="/cek-pesanan" className="kss-btn-primary">
              Cek dengan kode servis
            </Link>
          }
        />
      ) : (
        <ul className="space-y-4">
          {tickets.map((ticket) => (
            <li key={ticket.code} className="rounded-lg border border-line bg-white p-4 sm:p-5" data-ticket={ticket.code}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="kss-num text-title text-ink">{ticket.code}</span>
                <StatusPill tone={ticket.stage === SERVICE_CANCELLED_STAGE ? 'danger' : ticket.stage === 'completed' ? 'ok' : 'accent'}>
                  {stageLabel(labels, ticket.stage)}
                </StatusPill>
                <span className="ml-auto text-meta text-ink-soft">{date(ticket.createdAt)}</span>
              </div>
              <p className="mt-2 text-body-sm font-semibold text-ink">{ticket.device}</p>
              <p className="text-body-sm text-ink-soft">{ticket.complaint}</p>
              {ticket.estimateIdr !== null && (
                <p className="mt-1 text-body-sm">
                  Estimasi biaya <Price value={ticket.estimateIdr} />
                </p>
              )}
              <details className="mt-3">
                <summary className="cursor-pointer text-body-sm font-semibold text-ink">Lihat progres</summary>
                <div className="mt-3">
                  <TicketTimeline
                    stage={ticket.stage}
                    events={ticket.events.map((event) => ({ stage: event.stage, note: event.note, at: event.createdAt }))}
                  />
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 flex items-center gap-2 text-meta text-ink-soft">
        <MessageCircle aria-hidden className="h-3.5 w-3.5" />
        Pertanyaan soal servis? Hubungi teknisi lewat WhatsApp dengan menyebut kode servis.
      </p>
    </div>
  );
}

export default function MyServicePage() {
  return (
    <AccountPage>
      <Tickets />
    </AccountPage>
  );
}
