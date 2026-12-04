'use client';

import React, { useState } from 'react';
import { Check, ShoppingBag } from 'lucide-react';
import { useRetailCartStore, type RetailCartInput } from '@/store/useRetailCartStore';

export function AddToCartButton({
  product,
  disabled = false,
  className = '',
  iconOnly = false,
  primary = false,
  label = 'Keranjang',
}: {
  product: RetailCartInput;
  disabled?: boolean;
  className?: string;
  /** Tombol bulat 44px; teksnya tetap dibacakan pembaca layar. */
  iconOnly?: boolean;
  /** Aksi utama (orange) di halaman produk. */
  primary?: boolean;
  label?: string;
}) {
  const addItem = useRetailCartStore((state) => state.addItem);
  const [added, setAdded] = useState(false);

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        addItem(product);
        setAdded(true);
        window.setTimeout(() => setAdded(false), 1600);
      }}
      aria-label={`Tambah ${product.name} ke keranjang`}
      title={iconOnly ? 'Tambah ke keranjang' : undefined}
      className={`${primary ? 'kss-btn-primary' : 'kss-btn-outline'} disabled:cursor-not-allowed disabled:opacity-50 ${iconOnly ? 'h-11 w-11 shrink-0 px-0' : ''} ${className}`}
    >
      {added ? <Check aria-hidden className="h-4 w-4" /> : <ShoppingBag aria-hidden className="h-4 w-4" />}
      <span className={iconOnly ? 'sr-only' : undefined}>{added ? 'Ditambahkan' : label}</span>
    </button>
  );
}
