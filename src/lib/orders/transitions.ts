/** Tabel status pesanan (docs/PLATFORM_PLAN.md §5.3). Murni, dipakai repositori dan tampilan admin. */
import type { OrderStatus } from '@/lib/data/repos/types';

export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  awaiting_shipping_quote: ['awaiting_payment', 'cancelled'],
  awaiting_payment: ['payment_review', 'paid', 'cancelled', 'expired'],
  payment_review: ['paid', 'awaiting_payment', 'cancelled'],
  paid: ['processing', 'refunded'],
  processing: ['ready_for_pickup', 'shipped', 'refunded'],
  ready_for_pickup: ['completed', 'refunded'],
  shipped: ['completed', 'refunded'],
  completed: ['refunded'],
  cancelled: [],
  expired: [],
  refunded: [],
};

/** Batas bayar setelah pesanan siap dibayar. */
export const PAYMENT_WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * Langkah yang boleh ditekan admin. Lunas dan pemeriksaan hanya lewat pembayaran,
 * ongkir lewat formulirnya sendiri, dan kedaluwarsa oleh sistem.
 */
export function adminTransitions(status: OrderStatus, fulfillment: 'pickup' | 'delivery'): OrderStatus[] {
  const blocked: OrderStatus[] = [
    'paid',
    'payment_review',
    'awaiting_payment',
    'expired',
    fulfillment === 'pickup' ? 'shipped' : 'ready_for_pickup',
  ];
  return ORDER_TRANSITIONS[status].filter((next) => !blocked.includes(next));
}

export const canCustomerCancel = (status: OrderStatus): boolean =>
  status === 'awaiting_shipping_quote' || status === 'awaiting_payment';
