import React from 'react';
import { listMyOrders } from '@/lib/dal/customer';
import { AccountPage } from '../_components/AccountPage';
import { AccountTabs } from '../_components/AccountTabs';
import { OrderList } from '../_components/OrderList';

async function History() {
  const orders = await listMyOrders();
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-4 font-display text-h2 font-extrabold tracking-tight text-ink">Riwayat pesanan</h1>
      <AccountTabs current="/akun/pesanan" />
      <OrderList orders={orders} />
    </div>
  );
}

export default function OrderHistoryPage() {
  return (
    <AccountPage>
      <History />
    </AccountPage>
  );
}
