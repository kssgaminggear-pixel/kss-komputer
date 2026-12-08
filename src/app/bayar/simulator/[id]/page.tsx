import React from 'react';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { AccountPage, Visual } from '@/app/akun/_components/AccountPage';
import { Price } from '@/components/ui/Price';
import { requireCustomer } from '@/lib/dal/customer';
import { paymentOf, simulatorEnabled } from '@/lib/dal/orders';
import { SimulatorForm } from './SimulatorForm';

export const metadata: Metadata = { title: 'Simulator pembayaran — KSS Komputer', robots: { index: false, follow: false } };

type Props = { params: Promise<{ id: string }> };

async function Simulator({ params }: Props) {
  const customer = await requireCustomer('/akun/pesanan');
  // Di produksi simulator tidak terdaftar, jadi halaman ini tidak ada.
  if (!(await simulatorEnabled())) notFound();
  const found = await paymentOf(customer.id, (await params).id);
  if (!found || found.payment.provider !== 'simulator') notFound();
  if (found.payment.status !== 'pending') redirect(`/akun/pesanan/${found.order.code}`);

  return (
    <div className="mx-auto max-w-md space-y-4">
      <p role="note" className="rounded-full bg-block-ink px-4 py-2 text-center text-body-sm font-semibold text-white">
        Simulator — bukan pembayaran sungguhan
      </p>
      <Visual />
      <section className="rounded-lg border border-line bg-white p-5">
        <h1 className="kss-code text-title text-ink">{found.order.code}</h1>
        <Price value={found.payment.amountIdr} className="mt-1 text-3xl text-ink" />
        <SimulatorForm paymentId={found.payment.id} />
      </section>
    </div>
  );
}

export default function SimulatorPage(props: Props) {
  return (
    <AccountPage>
      <Simulator {...props} />
    </AccountPage>
  );
}
