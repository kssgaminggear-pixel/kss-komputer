import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { AdminPage } from '@/components/admin/AdminPage';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { EmptyState } from '@/components/ui/EmptyState';
import { Price } from '@/components/ui/Price';
import { getReconciliation } from '@/lib/dal/reconcile';
import type { FlaggedOutcome } from '@/lib/data/repos/types';
import { ReconcileForm } from './ReconcileForm';

export const metadata: Metadata = { title: 'Rekonsiliasi pembayaran — Admin KSS', robots: { index: false, follow: false } };

const FLAG_LABEL: Record<FlaggedOutcome, string> = {
  amount_mismatch: 'Nominal tidak cocok. Pembayaran tidak diubah.',
  late_paid: 'Penyedia mencatat lunas, tetapi pembayaran sudah ditutup. Periksa dan proses manual.',
  ignored_regression: 'Kabar status mundur diabaikan.',
  review: 'Perlu tinjauan manual di dasbor penyedia (fraud challenge).',
  refunded_external: 'Dikembalikan dari sisi penyedia. Putuskan status pesanan.',
};

const dateTime = (date: Date) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(date);

const PANEL = 'rounded-lg border border-line bg-white p-4';

async function Reconciliation() {
  const view = await getReconciliation();
  return (
    <div className="space-y-4">
      {!view.stored && <StorageOffNotice reason="Penyimpanan atau checkout belum aktif, jadi belum ada pembayaran gateway." />}
      <section aria-label="Gateway" className={PANEL}>
        <h2 className="text-title text-ink">Gateway</h2>
        <ul className="mt-2 divide-y divide-line text-body-sm">
          {view.gateways.map((gateway) => (
            <li key={gateway.id} data-gateway={gateway.id} data-state={gateway.state} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span className="font-semibold text-ink">{gateway.name}</span>
              <span className="text-ink-soft">
                {gateway.state === 'active'
                  ? gateway.sandbox
                    ? 'Aktif (sandbox)'
                    : 'Aktif'
                  : gateway.state === 'partial'
                    ? `Belum lengkap: ${gateway.missing.join(', ')}`
                    : 'Belum dikonfigurasi'}
              </span>
            </li>
          ))}
          <li className="flex flex-wrap items-center justify-between gap-2 py-2">
            <span className="font-semibold text-ink">Cron harian</span>
            <span className="text-ink-soft">{view.cron ? 'CRON_SECRET terpasang' : 'CRON_SECRET belum diatur'}</span>
          </li>
        </ul>
        {view.canRun && view.stored && (
          <div className="mt-3">
            <ReconcileForm />
          </div>
        )}
      </section>

      <section aria-label="Pembayaran menunggu" className={PANEL}>
        <h2 className="text-title text-ink">Gateway menunggu kabar</h2>
        {view.pending.length === 0 ? (
          <EmptyState title="Tidak ada" description="Semua pembayaran gateway sudah selesai." />
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {view.pending.map(({ payment, orderCode, stale }) => (
              <li key={payment.id} data-stale={stale} className="flex flex-wrap items-baseline justify-between gap-2 py-3 text-body-sm">
                <span>
                  <Link href={`/admin/pesanan/${orderCode}`} className="kss-link kss-code">
                    {orderCode}
                  </Link>{' '}
                  · {payment.provider} · {dateTime(payment.createdAt)}
                </span>
                <span className="flex items-baseline gap-2">
                  {stale && <span className="font-semibold text-amber-800">Lewat batas, belum ada kabar</span>}
                  <Price value={payment.amountIdr} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Tidak cocok" className={PANEL}>
        <h2 className="text-title text-ink">Tidak cocok atau perlu dilihat</h2>
        {view.flagged.length === 0 ? (
          <EmptyState title="Tidak ada" description="Kejadian webhook yang janggal muncul di sini." />
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {view.flagged.map((event) => (
              <li key={`${event.provider}:${event.providerEventId}`} data-flag={event.outcome} className="space-y-1 py-3 text-body-sm">
                <p className="flex flex-wrap justify-between gap-2">
                  <span className="font-semibold text-ink">
                    {event.provider} · {String(event.payload.transaction_status ?? event.payload.status ?? '-')}
                  </span>
                  <span className="text-ink-soft">{dateTime(event.receivedAt)}</span>
                </p>
                <p className="text-ink-soft">{FLAG_LABEL[event.outcome]}</p>
                {typeof event.payload.gross_amount === 'number' || typeof event.payload.amount === 'number' ? (
                  <p className="text-meta text-ink-soft">
                    Nominal penyedia <Price value={Number(event.payload.gross_amount ?? event.payload.amount)} />
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function ReconciliationPage() {
  return (
    <AdminPage title="Rekonsiliasi pembayaran" description="Bandingkan pembayaran gateway dengan kabar penyedia.">
      <Reconciliation />
    </AdminPage>
  );
}
