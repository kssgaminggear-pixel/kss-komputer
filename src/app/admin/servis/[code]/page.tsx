import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MessageCircle } from 'lucide-react';
import { AdminPage } from '@/components/admin/AdminPage';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { Price } from '@/components/ui/Price';
import { StatusPill } from '@/components/ui/StatusPill';
import { SERVICE_CANCELLED_STAGE } from '@/lib/constants';
import { getContent } from '@/lib/content/get';
import { stageLabel } from '@/lib/content/labels';
import { getTicketForAdmin, requireTickets, ticketsEnabled } from '@/lib/dal/tickets';
import { AdvanceForm, TicketNoteForm } from '../TicketForms';

export const metadata: Metadata = { title: 'Detail servis — Admin KSS', robots: { index: false, follow: false } };

type Props = { params: Promise<{ code: string }> };

const dateTime = (date: Date) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(date);

const PANEL = 'rounded-lg border border-line bg-white p-4';

async function Detail({ params }: Props) {
  await requireTickets();
  if (!ticketsEnabled()) return <StorageOffNotice reason="Penyimpanan belum aktif." />;
  const detail = await getTicketForAdmin((await params).code);
  const labels = await getContent('site.labels');
  if (!detail) notFound();
  const { ticket, phoneWa, waUrl, canWrite, linkedAccount, nextStages } = detail;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="kss-code text-title text-ink">{ticket.code}</h2>
          <span data-ticket-stage={ticket.stage}>
            <StatusPill tone={ticket.stage === SERVICE_CANCELLED_STAGE ? 'danger' : ticket.stage === 'completed' ? 'ok' : 'accent'}>
              {stageLabel(labels, ticket.stage)}
            </StatusPill>
          </span>
          <Link href="/admin/servis" className="kss-link ml-auto text-body-sm">
            Semua tiket
          </Link>
        </div>

        <section aria-label="Pelanggan" className={`${PANEL} space-y-1 text-body-sm text-ink`}>
          <p className="font-semibold">{ticket.customerName}</p>
          <p className="kss-num text-ink-soft">{phoneWa ?? `••••${ticket.phoneWaLast4}`}</p>
          <p>{ticket.device}</p>
          <p className="text-ink-soft">Keluhan: {ticket.complaint}</p>
          {ticket.estimateIdr !== null && (
            <p>
              Estimasi <Price value={ticket.estimateIdr} />
            </p>
          )}
          <p className="text-meta text-ink-soft">{linkedAccount ? 'Tertaut ke akun pelanggan.' : 'Belum tertaut ke akun.'}</p>
          {waUrl && (
            <a href={waUrl} target="_blank" rel="noopener noreferrer" className="kss-btn-wa mt-3 h-10">
              <MessageCircle aria-hidden className="h-4 w-4" />
              Kabari lewat WhatsApp
            </a>
          )}
        </section>

        <section aria-label="Riwayat" className={PANEL}>
          <h3 className="text-body font-semibold text-ink">Riwayat</h3>
          <ol className="mt-2 divide-y divide-line text-body-sm">
            {[...ticket.events].reverse().map((event, index) => (
              <li key={index} className="space-y-0.5 py-2">
                <p className="flex flex-wrap justify-between gap-2">
                  <span className="font-semibold text-ink">{stageLabel(labels, event.stage)}</span>
                  <span className="text-ink-soft">{dateTime(event.createdAt)}</span>
                </p>
                {event.notePublic && <p className="text-ink">Untuk pelanggan: {event.notePublic}</p>}
                {event.noteInternal && <p className="text-ink-soft">Internal: {event.noteInternal}</p>}
              </li>
            ))}
          </ol>
        </section>
      </div>

      {canWrite && (
        <aside className="space-y-4">
          {nextStages.length > 0 && (
            <section aria-label="Ubah tahap" className={PANEL}>
              <AdvanceForm code={ticket.code} options={nextStages} />
            </section>
          )}
          <section aria-label="Catatan" className={PANEL}>
            <TicketNoteForm code={ticket.code} />
          </section>
        </aside>
      )}
    </div>
  );
}

export default function AdminTicketPage(props: Props) {
  return (
    <AdminPage title="Detail servis">
      <Detail {...props} />
    </AdminPage>
  );
}
