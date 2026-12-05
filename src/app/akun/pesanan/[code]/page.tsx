import React from 'react';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { Package } from 'lucide-react';
import { Price } from '@/components/ui/Price';
import { getMyOrder } from '@/lib/dal/customer';
import { AccountPage } from '../../_components/AccountPage';
import { AccountTabs } from '../../_components/AccountTabs';
import { OrderStatusPill, orderDate } from '../../_components/OrderList';

type Props = { params: Promise<{ code: string }> };

async function Detail({ params }: Props) {
  const order = await getMyOrder((await params).code);
  if (!order) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="kss-num mb-4 text-h2 font-bold text-ink">{order.code}</h1>
      <AccountTabs current="/akun/pesanan" />
      <div className="mb-3 flex flex-wrap items-center gap-2 text-body-sm text-ink-soft">
        <OrderStatusPill status={order.status} />
        <span>{orderDate(order.createdAt)}</span>
        <span>{order.fulfillment === 'pickup' ? 'Ambil di toko' : 'Dikirim'}</span>
      </div>
      {/* Hanya nama, jumlah, dan total: harga satuan tidak ditampilkan. */}
      <ul className="divide-y divide-line rounded-lg border border-line bg-white">
        {order.items.map((item, index) => (
          <li key={index} className="flex items-center gap-3 p-3">
            <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-paper-deep">
              {item.image?.startsWith('/images/') ? (
                <Image src={item.image} alt="" fill sizes="56px" className="object-cover" />
              ) : (
                <Package aria-hidden className="h-5 w-5 text-zinc-500" />
              )}
            </span>
            <span className="min-w-0 flex-1 text-body-sm font-semibold text-ink">{item.name}</span>
            <span className="kss-num text-body-sm text-ink-soft">{item.qty}x</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 flex items-baseline justify-between rounded-lg border border-line bg-white p-4 text-body-sm font-semibold text-ink">
        <span>Total</span>
        <Price value={order.totalIdr} className="text-title" />
      </p>
    </div>
  );
}

export default function OrderDetailPage(props: Props) {
  return (
    <AccountPage>
      <Detail {...props} />
    </AccountPage>
  );
}
