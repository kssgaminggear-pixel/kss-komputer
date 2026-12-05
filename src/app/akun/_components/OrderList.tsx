import React from 'react';
import Link from 'next/link';
import { ChevronRight, Store } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { Price } from '@/components/ui/Price';
import { StatusPill, type StatusTone } from '@/components/ui/StatusPill';
import type { OrderStatus, OrderSummary } from '@/lib/data/repos/types';

export const ORDER_STATUS: Record<OrderStatus, [string, StatusTone]> = {
  awaiting_shipping_quote: ['Menunggu ongkir', 'warn'],
  awaiting_payment: ['Menunggu pembayaran', 'warn'],
  payment_review: ['Pembayaran diperiksa', 'warn'],
  paid: ['Lunas', 'ok'],
  processing: ['Diproses', 'neutral'],
  ready_for_pickup: ['Siap diambil', 'accent'],
  shipped: ['Dikirim', 'accent'],
  completed: ['Selesai', 'ok'],
  cancelled: ['Dibatalkan', 'danger'],
  expired: ['Kedaluwarsa', 'danger'],
  refunded: ['Dana dikembalikan', 'neutral'],
};

export const orderDate = (date: Date) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' }).format(date);

export function OrderStatusPill({ status }: { status: OrderStatus }) {
  const [label, tone] = ORDER_STATUS[status];
  return <StatusPill tone={tone}>{label}</StatusPill>;
}

export function OrderList({ orders }: { orders: OrderSummary[] }) {
  if (!orders.length) {
    return (
      <EmptyState
        title="Belum ada pesanan"
        description="Pesanan yang tercatat di akun ini muncul di sini."
        action={
          <Link href="/toko" className="kss-btn-primary">
            <Store aria-hidden className="h-4 w-4" />
            Lihat Toko
          </Link>
        }
      />
    );
  }
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-white">
      {orders.map((order) => (
        <li key={order.code}>
          <Link href={`/akun/pesanan/${order.code}`} className="flex items-center gap-3 p-4 hover:bg-paper-deep">
            <span className="min-w-0 flex-1">
              <span className="kss-num block text-body-sm font-semibold text-ink">{order.code}</span>
              <span className="text-meta text-ink-soft">{orderDate(order.createdAt)}</span>
              <span className="mt-1 flex flex-wrap gap-1.5">
                <OrderStatusPill status={order.status} />
                {order.isSample && <StatusPill>Contoh</StatusPill>}
              </span>
            </span>
            <Price value={order.totalIdr} className="text-body-sm" />
            <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-zinc-400" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
