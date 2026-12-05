import React from 'react';
import Link from 'next/link';
import { listMyOrders, requireCustomer } from '@/lib/dal/customer';
import { AccountPage, Visual } from './_components/AccountPage';
import { AccountTabs } from './_components/AccountTabs';
import { OrderList } from './_components/OrderList';

async function Summary() {
  const customer = await requireCustomer();
  const orders = await listMyOrders('/akun');
  return (
    <>
      <h1 className="mb-4 font-display text-h2 font-extrabold tracking-tight text-ink">Halo, {customer.name}</h1>
      <AccountTabs current="/akun" />
      <div className="grid gap-5 lg:grid-cols-[2fr_1fr] lg:items-start">
        <section aria-label="Pesanan terbaru">
          <OrderList orders={orders.slice(0, 3)} />
        </section>
        <Link href="/paket-rakitan" className="group overflow-hidden rounded-md border border-line bg-white">
          <Visual />
          <span className="block px-3 py-2 text-body-sm font-semibold text-ink group-hover:underline">
            Paket PC siap pakai
          </span>
        </Link>
      </div>
    </>
  );
}

export default function AccountHomePage() {
  return (
    <AccountPage>
      <Summary />
    </AccountPage>
  );
}
