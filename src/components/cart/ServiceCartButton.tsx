import React from 'react';
import { AddToCartButton } from '@/components/toko/AddToCartButton';
import { accountsEnabled } from '@/lib/auth/accounts-enabled';
import type { ServicePackage } from '@/lib/types';

/** Jasa hanya bisa dibayar di situs bila harganya sudah diisi; tanpa harga tetap lewat booking. */
export function ServiceCartButton({ service, className }: { service: ServicePackage; className?: string }) {
  if (!accountsEnabled() || !service.price) return null;
  return (
    <AddToCartButton
      label="Tambah jasa ke keranjang"
      className={className}
      product={{
        kind: 'jasa',
        id: service.slug,
        slug: service.slug,
        name: service.title,
        unitPrice: service.price,
        image: service.image?.desktop,
      }}
    />
  );
}
