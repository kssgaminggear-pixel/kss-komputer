import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { ORDER_STATUS, OrderStatusPill, orderDate } from '@/app/akun/_components/OrderList';
import { AdminPage } from '@/components/admin/AdminPage';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { DataTable, FilterChips, Pager, ROW } from '@/components/admin/DataList';
import { EmptyState } from '@/components/ui/EmptyState';
import { Price } from '@/components/ui/Price';
import { getContent } from '@/lib/content/get';
import { orderLabel } from '@/lib/content/labels';
import { listOrdersForAdmin, requireSales, salesStored } from '@/lib/dal/sales';
import type { OrderStatus } from '@/lib/data/repos/types';

export const metadata: Metadata = { title: 'Pesanan — Admin KSS', robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ status?: string; hal?: string; q?: string }> };

const FILTERS: OrderStatus[] = ['awaiting_shipping_quote', 'awaiting_payment', 'payment_review', 'paid', 'processing'];

async function Orders({ searchParams }: Props) {
  await requireSales();
  if (!salesStored()) return <StorageOffNotice reason="Penyimpanan belum aktif, jadi belum ada pesanan di situs." />;
  const params = await searchParams;
  const labels = await getContent('site.labels');
  const status = Object.keys(ORDER_STATUS).find((key) => key === params.status) as OrderStatus | undefined;
  const q = (params.q ?? '').trim().slice(0, 40);
  const result = await listOrdersForAdmin(status, Number(params.hal) || 1, q || undefined);
  const base = { ...(q ? { q } : {}) };
  const query = (page: number) => `/admin/pesanan?${new URLSearchParams({ ...base, ...(status ? { status } : {}), hal: String(page) })}`;

  return (
    <>
      <form action="/admin/pesanan" role="search" className="mb-3 flex gap-2">
        {status && <input type="hidden" name="status" value={status} />}
        <input
          type="search"
          name="q"
          defaultValue={q}
          maxLength={40}
          placeholder="Cari kode pesanan"
          aria-label="Cari kode pesanan"
          className="kss-code h-11 min-w-0 flex-1 rounded-full border border-zinc-300 bg-white px-4 text-body-sm text-ink sm:max-w-xs"
        />
        <button type="submit" className="kss-btn kss-btn-outline">Cari</button>
      </form>
      <FilterChips
        label="Saring status"
        items={[undefined, ...FILTERS].map((value) => ({
          href: `/admin/pesanan${value || q ? `?${new URLSearchParams({ ...base, ...(value ? { status: value } : {}) })}` : ''}`,
          label: value ? orderLabel(labels, value) : 'Semua',
          active: value === status,
        }))}
      />
      {result.items.length === 0 ? (
        <EmptyState
          title={q ? 'Kode tidak ditemukan' : 'Belum ada pesanan'}
          description={q ? 'Coba potongan kode lain atau hapus saringan status.' : 'Pesanan dari situs muncul di sini.'}
        />
      ) : (
        <DataTable label="Daftar pesanan" columns="9rem minmax(0,1fr) 7.5rem 11rem 8rem 1rem" head={['Kode', 'Pelanggan', 'Tanggal', 'Status', 'Total', '']}>
          {result.items.map((order) => (
            <Link key={order.code} role="row" href={`/admin/pesanan/${order.code}`} className={ROW}>
              <span role="cell" className="kss-code text-body-sm font-semibold text-ink max-md:w-full">{order.code}</span>
              <span role="cell" className="min-w-0 truncate text-body-sm text-ink">
                {order.customerName}
                <span className="text-ink-soft"> · {order.fulfillment === 'pickup' ? 'Ambil' : 'Kirim'}</span>
              </span>
              <span role="cell" className="text-meta text-ink-soft">{orderDate(order.createdAt)}</span>
              <span role="cell">
                <OrderStatusPill status={order.status} />
              </span>
              <span role="cell" className="max-md:ml-auto md:text-right">
                <Price value={order.totalIdr} className="text-body-sm text-ink" />
              </span>
              <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-zinc-500 max-md:hidden" />
            </Link>
          ))}
        </DataTable>
      )}
      <Pager page={result.page} pageSize={result.pageSize} total={result.total} href={query} noun="pesanan" />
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
