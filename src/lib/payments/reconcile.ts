/**
 * Rekonsiliasi pembayaran gateway: bertanya ke penyedia untuk pembayaran yang masih `pending`,
 * menerapkan hasilnya lewat jalur webhook, dan mengakhiri yang sudah lewat batas. Dipakai cron
 * dan tombol admin. Galat penyedia tidak pernah membuat pembayaran dianggap kedaluwarsa.
 */
import 'server-only';
import { ConflictError } from '@/lib/data/errors';
import type { Repos } from '@/lib/data/repos/types';
import { PAYMENT_WINDOW_MS } from '@/lib/orders/transitions';
import { applyGatewayEvent } from './apply';
import type { FetchLike } from './gateway';
import { getGateway, type Env } from './index';

/** Tambahan waktu setelah batas bayar sebelum pembayaran tanpa kabar ditutup sistem. */
export const EXPIRY_GRACE_MS = 15 * 60 * 1000;
/** Pembayaran yang baru dibuat belum perlu ditanyakan. */
const MIN_AGE_MS = 2 * 60 * 1000;

export interface ReconcileReport {
  ordersExpired: number;
  checked: number;
  synced: number;
  expired: number;
  errors: number;
}

export interface ReconcileDeps {
  repos: Repos;
  env?: Env;
  fetch?: FetchLike;
  now?: Date;
}

export async function reconcilePayments({ repos, env = process.env, fetch: http = fetch, now = new Date() }: ReconcileDeps): Promise<ReconcileReport> {
  const report: ReconcileReport = { ordersExpired: 0, checked: 0, synced: 0, expired: 0, errors: 0 };

  // Tanya penyedia lebih dulu: pembayaran yang terlambat dikabari harus lunas sebelum pesanannya kedaluwarsa.
  for (const payment of await repos.payments.listOpenGateway()) {
    const gateway = getGateway(payment.provider, env);
    if (!gateway || now.getTime() - payment.createdAt.getTime() < MIN_AGE_MS) continue;
    report.checked += 1;
    let outcome: string | undefined;
    try {
      const event = await gateway.fetchStatus(payment.id, payment.amountIdr, { fetch: http, env });
      if (event) {
        const result = await applyGatewayEvent(repos, gateway.id, event);
        if (result === 'applied') report.synced += 1;
        outcome = event.outcome;
      }
    } catch {
      report.errors += 1;
      continue;
    }
    const stillPending = (await repos.payments.get(payment.id))?.status === 'pending';
    const overdue = payment.expiresAt && payment.expiresAt.getTime() + EXPIRY_GRACE_MS < now.getTime();
    if (stillPending && overdue && (outcome === undefined || outcome === 'pending')) {
      try {
        await repos.payments.settle(payment.id, 'expired', { kind: 'system', id: 'cron:payments' }, 'Waktu bayar habis.');
        report.expired += 1;
      } catch (error) {
        if (!(error instanceof ConflictError)) throw error;
      }
    }
  }
  report.ordersExpired = await repos.orders.expireOverdue(new Date(now.getTime() - PAYMENT_WINDOW_MS));
  return report;
}
