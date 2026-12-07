/** Rekonsiliasi pembayaran gateway untuk admin (WP C4). Sesi dan izin diperiksa di sini. */
import 'server-only';
import { accountsEnabled } from '@/lib/auth/accounts-enabled';
import { getRepos } from '@/lib/data';
import type { FlaggedPaymentEvent, Payment } from '@/lib/data/repos/types';
import { cronConfigured, gatewayStatuses, type GatewayStatus } from '@/lib/payments';
import { EXPIRY_GRACE_MS, reconcilePayments, type ReconcileReport } from '@/lib/payments/reconcile';
import { can } from './admin';
import { act, requireSales, salesStored } from './sales';

export interface PendingGatewayPayment {
  payment: Payment;
  orderCode: string;
  /** Lewat batas bayar tetapi belum ada kabar dari penyedia. */
  stale: boolean;
}

export interface ReconciliationView {
  stored: boolean;
  gateways: GatewayStatus[];
  cron: boolean;
  pending: PendingGatewayPayment[];
  flagged: FlaggedPaymentEvent[];
  canRun: boolean;
}

export async function getReconciliation(): Promise<ReconciliationView> {
  const user = await requireSales('sales.read');
  const base = { gateways: gatewayStatuses(), cron: cronConfigured(), canRun: can(user, 'payments.verify') };
  if (!salesStored() || !accountsEnabled()) return { ...base, stored: false, pending: [], flagged: [] };
  const { payments } = await getRepos();
  const now = Date.now();
  const pending = await Promise.all(
    (await payments.listOpenGateway(100)).map(async (payment) => ({
      payment,
      orderCode: (await payments.get(payment.id))?.orderCode ?? '-',
      stale: Boolean(payment.expiresAt && payment.expiresAt.getTime() + EXPIRY_GRACE_MS < now),
    }))
  );
  return { ...base, stored: true, pending, flagged: await payments.listFlaggedEvents(50) };
}

/** Jalankan rekonsiliasi sekarang (sama dengan cron). */
export async function runReconciliationAsAdmin() {
  let report: ReconcileReport | undefined;
  const result = await act('payments.verify', async () => {
    report = await reconcilePayments({ repos: await getRepos() });
  });
  return result.ok && report ? { ok: true as const, report } : { ok: false as const, error: result.ok ? 'Gagal.' : result.error };
}
