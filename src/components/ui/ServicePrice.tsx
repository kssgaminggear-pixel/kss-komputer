import React from 'react';
import { Price } from '@/components/ui/Price';

/**
 * Harga jasa hanya tampil bila datanya diisi dari daftar harga toko.
 * Selama kosong, pengunjung diarahkan bertanya lewat WhatsApp.
 */
export function ServicePrice({
  price,
  priceMax,
  className,
  askClassName = 'text-body-sm font-semibold text-ink',
}: {
  price?: number;
  priceMax?: number;
  /** Kelas untuk angka harga. */
  className: string;
  /** Kelas untuk ajakan bertanya. */
  askClassName?: string;
}) {
  if (!price) return <span className={askClassName}>Tanya harga lewat WhatsApp</span>;
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2">
      <Price value={price} className={className} />
      {priceMax && priceMax > price ? (
        <span className="text-body-sm text-zinc-600">
          sampai <Price value={priceMax} className="text-ink" />
        </span>
      ) : null}
    </span>
  );
}
