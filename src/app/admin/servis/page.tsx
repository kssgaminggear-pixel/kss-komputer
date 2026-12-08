import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { AdminPage } from '@/components/admin/AdminPage';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusPill } from '@/components/ui/StatusPill';
import { SERVICE_CANCELLED_STAGE, SERVICE_STAGES } from '@/lib/constants';
import { getContent } from '@/lib/content/get';
import { stageLabel } from '@/lib/content/labels';
import { can, requireAdmin } from '@/lib/dal/admin';
import { listTicketsForAdmin, requireTickets, ticketsEnabled } from '@/lib/dal/tickets';
import { NewTicketForm } from './TicketForms';

export const metadata: Metadata = { title: 'Servis — Admin KSS', robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ tahap?: string; hal?: string }> };

const date = (value: Date) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' }).format(value);

async function Tickets({ searchParams }: Props) {
  await requireTickets();
  if (!ticketsEnabled()) return <StorageOffNotice reason="Penyimpanan belum aktif, jadi belum ada tiket servis di situs." />;
  const user = await requireAdmin();
  const params = await searchParams;
  const labels = await getContent('site.labels');
  const stages: string[] = [...SERVICE_STAGES, SERVICE_CANCELLED_STAGE];
  const stage = stages.find((value) => value === params.tahap);
  const result = await listTicketsForAdmin(stage, Number(params.hal) || 1);
  const pages = Math.max(1, Math.ceil(result.total / result.pageSize));
  const query = (page: number) => `/admin/servis?${new URLSearchParams({ ...(stage ? { tahap: stage } : {}), hal: String(page) })}`;

  return (
    <>
      {can(user, 'tickets.write') && (
        <details className="mb-5 rounded-lg border border-line bg-white p-4" data-new-ticket>
          <summary className="cursor-pointer text-body font-semibold text-ink">Tiket baru</summary>
          <div className="mt-3">
            <NewTicketForm canLink={can(user, 'customers.contact')} />
          </div>
        </details>
      )}
      <nav aria-label="Saring tahap" className="mb-4 flex flex-wrap gap-2">
        {[undefined, ...stages].map((value) => (
          <Link
            key={value ?? 'semua'}
            href={value ? `/admin/servis?tahap=${value}` : '/admin/servis'}
            className={`kss-chip ${value === stage ? 'kss-chip-active' : ''}`}
          >
            {value ? stageLabel(labels, value) : 'Semua'}
          </Link>
        ))}
      </nav>
      {result.items.length === 0 ? (
        <EmptyState title="Belum ada tiket" description="Tiket dari booking web atau yang dibuat di meja muncul di sini." />
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-white">
          {result.items.map((ticket) => (
            <li key={ticket.code}>
              <Link href={`/admin/servis/${ticket.code}`} className="flex items-center gap-3 p-4 hover:bg-paper-deep">
                <span className="min-w-0 flex-1">
                  <span className="kss-code block text-body-sm font-semibold text-ink">{ticket.code}</span>
                  <span className="block text-meta text-ink-soft">
                    {ticket.customerName} · ••••{ticket.phoneWaLast4} · {ticket.device} · {date(ticket.createdAt)}
                  </span>
                  <span className="mt-1 inline-block">
                    <StatusPill tone={ticket.stage === SERVICE_CANCELLED_STAGE ? 'danger' : ticket.stage === 'completed' ? 'ok' : 'neutral'}>
                      {stageLabel(labels, ticket.stage)}
                    </StatusPill>
                  </span>
                </span>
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

export default function AdminServicePage(props: Props) {
  return (
    <AdminPage title="Servis" description="Buat tiket servis, ubah tahap, dan kabari pelanggan lewat WhatsApp.">
      <Tickets {...props} />
    </AdminPage>
  );
}
