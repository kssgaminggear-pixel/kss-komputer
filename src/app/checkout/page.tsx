import React from 'react';
import type { Metadata } from 'next';
import { AccountPage } from '@/app/akun/_components/AccountPage';
import { getMyProfile } from '@/lib/dal/customer';
import { lastAddress, paymentMethods } from '@/lib/dal/orders';
import { CheckoutClient } from './CheckoutClient';

export const metadata: Metadata = { title: 'Checkout — KSS Komputer', robots: { index: false, follow: false } };

async function Checkout() {
  const profile = await getMyProfile('/checkout');
  const [methods, saved] = await Promise.all([paymentMethods(), lastAddress(profile.id)]);
  return (
    <>
      <h1 className="mb-4 text-h2 text-ink">Checkout</h1>
      <CheckoutClient
        canPay={methods.length > 0}
        address={{ recipient: profile.name, phoneWa: profile.phoneWa ?? '', line: '', city: '', postalCode: '', ...saved }}
      />
    </>
  );
}

export default function CheckoutPage() {
  return (
    <AccountPage offTitle="Checkout di situs belum aktif">
      <Checkout />
    </AccountPage>
  );
}
