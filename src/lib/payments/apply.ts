/**
 * Menerapkan kejadian gateway ke pembayaran dan pesanan. Satu pintu untuk webhook dan
 * rekonsiliasi, jadi lunas lewat gateway menempuh jalur yang sama dengan verifikasi manual
 * (`payments.settle`: pembayaran lunas, pesanan `paid`, invoice terbit).
 */
import 'server-only';
import { ConflictError } from '@/lib/data/errors';
import type { Actor, Payment, Repos } from '@/lib/data/repos/types';
import type { GatewayEvent, GatewayId } from './gateway';

export type ApplyResult =
  | 'applied'
  | 'duplicate'
  | 'unknown'
  | 'noop'
  | 'amount_mismatch'
  | 'late_paid'
  | 'ignored_regression'
  | 'review'
  | 'refunded_external';

const FLAGGED: ReadonlySet<ApplyResult> = new Set(['amount_mismatch', 'late_paid', 'ignored_regression', 'review', 'refunded_external']);

const TERMINAL = new Set<Payment['status']>(['paid', 'failed', 'expired', 'refunded']);

const actorOf = (provider: GatewayId): Actor => ({ kind: 'system', id: `webhook:${provider}` });

/** Kejadian yang butuh perhatian disimpan dengan hasilnya agar muncul di rekonsiliasi. */
async function remember(repos: Repos, provider: GatewayId, event: GatewayEvent, result: ApplyResult, orderCode?: string) {
  const { duplicate } = await repos.payments.recordEvent({
    provider,
    providerEventId: event.eventId,
    paymentId: event.paymentId,
    payload: { ...event.safePayload, outcome: result },
  });
  if (!duplicate && FLAGGED.has(result)) {
    await repos.audit.log({
      actorId: actorOf(provider).id,
      action: `payment.webhook.${result}`,
      entity: 'payment',
      entityId: event.paymentId,
      after: { order: orderCode ?? null, status: event.rawStatus, amountIdr: event.amountIdr },
    });
  }
}

export async function applyGatewayEvent(repos: Repos, provider: GatewayId, event: GatewayEvent): Promise<ApplyResult> {
  const payment = await repos.payments.get(event.paymentId);
  // Id asing: tidak dicatat, supaya tabel tidak tumbuh karena notifikasi uji coba.
  if (!payment || payment.provider !== provider) return 'unknown';

  const actor = actorOf(provider);
  const remembered = (result: ApplyResult) => remember(repos, provider, event, result, payment.orderCode).then(() => result);

  if (event.amountIdr !== payment.amountIdr) return remembered('amount_mismatch');
  if (event.outcome === 'pending') return 'noop';
  if (event.outcome === 'review') return remembered('review');

  if (event.outcome === 'refunded') {
    if (payment.status !== 'paid') return remembered('ignored_regression');
    await repos.payments.markStatus(payment.id, 'refunded', actor);
    // Pesanan tidak otomatis refund: uang dikembalikan oleh penyedia, status pesanan keputusan admin.
    return remembered('refunded_external');
  }

  if (payment.status === event.outcome) {
    await remember(repos, provider, event, 'duplicate');
    return 'duplicate';
  }

  try {
    await repos.payments.settle(payment.id, event.outcome, actor, event.outcome === 'paid' ? undefined : failureNote(event));
  } catch (error) {
    if (!(error instanceof ConflictError)) throw error;
    // Kalah balapan dengan kiriman yang sama, atau status mundur (mis. lunas lalu kedaluwarsa).
    const now = await repos.payments.get(payment.id);
    if (now?.status === event.outcome) return 'duplicate';
    if (event.outcome === 'paid' && now && TERMINAL.has(now.status)) return remembered('late_paid');
    return remembered('ignored_regression');
  }
  await remember(repos, provider, event, 'applied');
  return 'applied';
}

const failureNote = (event: GatewayEvent) =>
  event.outcome === 'expired' ? 'Waktu bayar habis.' : 'Pembayaran tidak berhasil di penyedia.';
