import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { ORDER_STATUS, OrderStatusPill, orderDate } from '@/app/akun/_components/OrderList';
import { AdminPage } from '@/components/admin/AdminPage';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { EmptyState } from '@/components/ui/EmptyState';
import { Price } from '@/components/ui/Price';
import { getContent } from '@/lib/content/get';
import { orderLabel } from '@/lib/content/labels';
import { listOrdersForAdmin, requireSales, salesStored } from '@/lib/dal/sales';
import type { OrderStatus } from '@/lib/data/repos/types';

export const metadata: Metadata = { title: 'Pesanan — Admin KSS', robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ status?: string; hal?: string }> };

const FILTERS: OrderStatus[] = ['awaiting_shipping_quote', 'awaiting_payment', 'payment_review', 'paid', 'processing'];

async function Orders({ searchParams }: Props) {
  await requireSales();
  if (!salesStored()) return <StorageOffNotice reason="Penyimpanan belum aktif, jadi belum ada pesanan di situs." />;
  const params = await searchParams;
  const labels = await getContent('site.labels');
  const status = Object.keys(ORDER_STATUS).find((key) => key === params.status) as OrderStatus | undefined;
  const result = await listOrdersForAdmin(status, Number(params.hal) || 1);
  const pages = Math.max(1, Math.ceil(result.total / result.pageSize));
  const query = (page: number) => `/admin/pesanan?${new URLSearchParams({ ...(status ? { status } : {}), hal: String(page) })}`;

  return (
    <>
      <nav aria-label="Saring status" className="mb-4 flex flex-wrap gap-2">
        {[undefined, ...FILTERS].map((value) => (
          <Link
            key={value ?? 'semua'}
            href={value ? `/admin/pesanan?status=${value}` : '/admin/pesanan'}
            className={`kss-chip ${value === status ? 'kss-chip-active' : ''}`}
          >
            {value ? orderLabel(labels, value) : 'Semua'}
          </Link>
        ))}
      </nav>
      {result.items.length === 0 ? (
        <EmptyState title="Belum ada pesanan" description="Pesanan dari situs muncul di sini." />
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-white">
          {result.items.map((order) => (
            <li key={order.code}>
              <Link href={`/admin/pesanan/${order.code}`} className="flex items-center gap-3 p-4 hover:bg-paper-deep">
                <span className="min-w-0 flex-1">
                  <span className="kss-code block text-body-sm font-semibold text-ink">{order.code}</span>
                  <span className="block text-meta text-ink-soft">
                    {order.customerName} · {orderDate(order.createdAt)} · {order.fulfillment === 'pickup' ? 'Ambil' : 'Kirim'}
                  </span>
                  <span className="mt-1 inline-block">
                    <OrderStatusPill status={order.status} />
                  </span>
                </span>
                <Price value={order.totalIdr} className="text-body-sm" />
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

export default function AdminOrdersPage(props: Props) {
  return (
    <AdminPage title="Pesanan" description="Isi ongkir, ubah status, dan lihat riwayat pesanan.">
      <Orders {...props} />
    </AdminPage>
  );
}
