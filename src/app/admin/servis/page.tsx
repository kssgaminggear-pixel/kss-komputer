import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { AdminPage } from '@/components/admin/AdminPage';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { DataTable, FilterChips, Pager, ROW } from '@/components/admin/DataList';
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
      <FilterChips
        label="Saring tahap"
        items={[undefined, ...stages].map((value) => ({
          href: value ? `/admin/servis?tahap=${value}` : '/admin/servis',
          label: value ? stageLabel(labels, value) : 'Semua',
          active: value === stage,
        }))}
      />
      {result.items.length === 0 ? (
        <EmptyState title="Belum ada tiket" description="Tiket dari booking web atau yang dibuat di meja muncul di sini." />
      ) : (
        <DataTable label="Daftar tiket servis" columns="9rem minmax(0,1fr) minmax(0,1fr) 7.5rem 10rem 1rem" head={['Kode', 'Pelanggan', 'Perangkat', 'Masuk', 'Tahap', '']}>
          {result.items.map((ticket) => (
            <Link key={ticket.code} role="row" href={`/admin/servis/${ticket.code}`} className={ROW}>
              <span role="cell" className="kss-code text-body-sm font-semibold text-ink max-md:w-full">{ticket.code}</span>
              <span role="cell" className="min-w-0 truncate text-body-sm text-ink">
                {ticket.customerName} <span className="kss-num text-ink-soft">••••{ticket.phoneWaLast4}</span>
              </span>
              <span role="cell" className="min-w-0 truncate text-body-sm text-ink-soft">{ticket.device}</span>
              <span role="cell" className="text-meta text-ink-soft">{date(ticket.createdAt)}</span>
              <span role="cell">
                <StatusPill tone={ticket.stage === SERVICE_CANCELLED_STAGE ? 'danger' : ticket.stage === 'completed' ? 'ok' : 'neutral'}>
                  {stageLabel(labels, ticket.stage)}
                </StatusPill>
              </span>
              <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-zinc-500 max-md:hidden" />
            </Link>
          ))}
        </DataTable>
      )}
      <Pager page={result.page} pageSize={result.pageSize} total={result.total} href={query} noun="tiket" />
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
