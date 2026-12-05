'use client';

import React from 'react';
import Link from 'next/link';
import { MessageCircle, Store } from 'lucide-react';
import { CartLines } from '@/components/cart/CartLines';
import { useContact } from '@/components/layout/SiteData';
import { PaymentInfo } from '@/components/payment/PaymentInfo';
import { EmptyState } from '@/components/ui/EmptyState';
import { Price } from '@/components/ui/Price';
import { useHydrated } from '@/lib/useHydrated';
import { selectCartTotal, useCartStore } from '@/store/useCartStore';

export function CartPageClient({ checkout }: { checkout: boolean }) {
  const hydrated = useHydrated();
  const contact = useContact();
  const items = useCartStore((state) => state.items);
  const total = useCartStore(selectCartTotal);
  const whatsAppUrl = useCartStore((state) => state.generateWhatsAppCheckoutUrl);

  if (!hydrated) return <div role="status" className="h-64 animate-pulse rounded-lg bg-paper-deep text-transparent">Memuat</div>;
  if (items.length === 0) {
    return (
      <EmptyState
        title="Keranjang masih kosong"
        description="Tambahkan produk, paket, atau jasa."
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
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      <section aria-label="Isi keranjang" className="rounded-lg border border-line bg-white px-4">
        <CartLines />
      </section>
      <aside className="space-y-3 rounded-lg border border-line bg-white p-4 lg:sticky lg:top-24">
        <p className="flex items-baseline justify-between text-body-sm font-semibold text-ink">
          <span>Subtotal</span>
          <Price value={total} className="text-title" />
        </p>
        {checkout ? (
          <Link href="/checkout" className="kss-btn-primary h-11 w-full">
            Checkout
          </Link>
        ) : (
          <PaymentInfo />
        )}
        <button
          type="button"
          onClick={() => window.open(whatsAppUrl(contact.whatsapp), '_blank', 'noopener,noreferrer')}
          className="kss-btn-wa h-11 w-full"
        >
          <MessageCircle aria-hidden className="h-4 w-4" />
          Pesan via WhatsApp admin
        </button>
      </aside>
    </div>
  );
}
