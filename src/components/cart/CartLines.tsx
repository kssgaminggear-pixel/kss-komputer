'use client';

import React from 'react';
import Image from 'next/image';
import { ExternalLink, Minus, Package, Plus, Trash2, Wrench } from 'lucide-react';
import { Price } from '@/components/ui/Price';
import type { CartKind } from '@/lib/orders/types';
import { cartKey, useCartStore } from '@/store/useCartStore';

export const KIND_LABEL: Record<CartKind, string> = { produk: 'Produk', paket: 'Total paket', jasa: 'Jasa, mulai' };

/** Gambar baris keranjang atau pesanan; tanpa gambar dipakai ikon. */
export function LineThumb({ src, kind }: { src?: string | null; kind: string }) {
  const Icon = kind === 'jasa' ? Wrench : Package;
  return (
    <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-paper-deep">
      {src && (src.startsWith('/images/') || src.startsWith('/api/media/')) ? (
        <Image src={src} alt="" fill sizes="56px" className="object-cover" />
      ) : (
        <Icon aria-hidden className="h-4 w-4 text-zinc-500" />
      )}
    </span>
  );
}

export function CartLines() {
  const items = useCartStore((state) => state.items);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);

  return (
    <ul className="divide-y divide-line">
      {items.map((item) => {
        const key = cartKey(item);
        return (
          <li key={key} className="flex items-start gap-3 py-3">
            <LineThumb src={item.image} kind={item.kind} />
            <div className="min-w-0 flex-1">
              <h3 className="line-clamp-2 text-body-sm font-semibold text-ink">{item.name}</h3>
              {item.kind !== 'produk' && <span className="kss-tag kss-tag-neutral mt-1">{KIND_LABEL[item.kind]}</span>}
              {item.tokopediaUrl && (
                <a
                  href={item.tokopediaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Beli ${item.name} di Tokopedia`}
                  className="mt-1 flex w-fit items-center gap-1 py-1 text-meta font-semibold text-[#00803F] hover:underline"
                >
                  Beli di Tokopedia
                  <ExternalLink aria-hidden className="h-3 w-3" />
                </a>
              )}
              <Price value={item.unitPrice} className="mt-1 text-body-sm text-ink" />
            </div>

            <div className="flex shrink-0 flex-col items-end gap-2">
              <button
                type="button"
                onClick={() => removeItem(key)}
                aria-label={`Hapus ${item.name}`}
                className="p-1 text-zinc-500 transition-colors hover:text-red-700"
              >
                <Trash2 aria-hidden className="h-3.5 w-3.5" />
              </button>
              <div className="flex items-center overflow-hidden rounded-full border border-line bg-white">
                <button
                  type="button"
                  aria-label={`Kurangi ${item.name}`}
                  onClick={() => updateQuantity(key, item.quantity - 1)}
                  className="px-2.5 py-1.5 text-zinc-600 hover:bg-paper-deep"
                >
                  <Minus aria-hidden className="h-3 w-3" />
                </button>
                <span className="kss-num w-8 text-center text-meta font-semibold text-ink">{item.quantity}</span>
                <button
                  type="button"
                  aria-label={`Tambah ${item.name}`}
                  onClick={() => updateQuantity(key, item.quantity + 1)}
                  className="px-2.5 py-1.5 text-zinc-600 hover:bg-paper-deep"
                >
                  <Plus aria-hidden className="h-3 w-3" />
                </button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
