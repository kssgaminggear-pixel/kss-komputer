import React from 'react';
import type { Metadata } from 'next';
import { PageShell } from '@/components/ui/PageShell';
import { accountsEnabled } from '@/lib/auth/accounts-enabled';
import { CartPageClient } from './CartPageClient';

export const metadata: Metadata = { title: 'Keranjang — KSS Komputer', robots: { index: false, follow: false } };

export default function CartPage() {
  return (
    <PageShell>
      <div className="kss-container py-6 lg:py-10">
        <h1 className="mb-4 text-h2 text-ink">Keranjang</h1>
        <CartPageClient checkout={accountsEnabled()} />
      </div>
    </PageShell>
  );
}
