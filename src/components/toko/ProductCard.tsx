import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, Star } from 'lucide-react';
import { MediaImage } from '@/components/ui/MediaImage';
import { Price } from '@/components/ui/Price';
import type { PublicMarketplaceProduct } from '@/lib/marketplace/types';
import type { CartInput } from '@/store/useCartStore';
import { AddToCartButton } from './AddToCartButton';
import { NAV_FORWARD } from '@/lib/motion';

export const formatRating = (value: number) =>
  value.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Rating dan jumlah terjual per produk dari data Tokopedia; tidak pernah dijumlah jadi klaim toko. */
export function RatingLine({ rating, soldLabel }: { rating: number; soldLabel: string }) {
  return (
    <p className="flex items-center gap-1 text-meta text-zinc-500">
      <Star aria-hidden className="h-3 w-3 fill-rating text-rating" />
      <span className="sr-only">Rating </span>
      <span className="kss-num">{formatRating(rating)}</span>
      <span aria-hidden>·</span>
      <span className="kss-num">{soldLabel}</span> terjual
    </p>
  );
}

/**
 * Kartu produk grid gaya marketplace: seluruh kartu jadi tautan ke detail (tautan nama
 * diregangkan), Tokopedia dan keranjang tetap aksi kecil terpisah di atasnya.
 */
export function ProductCardShell({
  href,
  name,
  image,
  priceIdr,
  rating,
  soldLabel,
  soldOut,
  tokopediaUrl,
  cart,
  lcp = false,
  sizes = '(min-width:1280px) 220px, (min-width:1024px) 22vw, (min-width:640px) 30vw, 46vw',
  Name = 'h3',
  media,
  frame = 'square',
  badge,
}: {
  href: string;
  name: string;
  image?: string;
  priceIdr: number;
  rating: number;
  soldLabel: string;
  soldOut: boolean;
  tokopediaUrl?: string;
  cart: CartInput;
  lcp?: boolean;
  sizes?: string;
  Name?: 'h3' | 'h4';
  /** Pembungkus foto opsional (mis. transisi Morph). */
  media?: (node: React.ReactNode) => React.ReactNode;
  /** `wide`: bingkai 4:3 dengan foto persegi maksimal 300px di tengah (kartu lebar di hasil paket). */
  frame?: 'square' | 'wide';
  /** Tag kecil di kiri atas foto. */
  badge?: string;
}) {
  const wide = frame === 'wide';
  const photo = wide ? (
    <span data-zoom className="absolute inset-0 flex items-center justify-center p-3">
      <span className="relative block aspect-square h-full max-h-[300px]">
        <MediaImage src={image} alt="" sizes="(min-width:640px) 300px, 90vw" className="object-contain" lcp={lcp} fallbackLabel="Foto menyusul" />
      </span>
    </span>
  ) : (
    <span data-zoom className="absolute inset-0 block">
      <MediaImage src={image} alt="" sizes={sizes} className="object-contain" lcp={lcp} fallbackLabel="Foto menyusul" />
    </span>
  );
  return (
    <article className="kss-depth-in kss-zoom kss-product-card group relative flex h-full min-w-0 flex-col">
      <span className={`relative block overflow-hidden border-b border-line-soft bg-white ${wide ? 'aspect-square sm:aspect-[4/3]' : 'aspect-square'} ${soldOut ? 'opacity-60' : ''}`}>
        {media ? media(photo) : photo}
        {badge && <span className="kss-tag kss-tag-soft absolute left-2 top-2 z-[1]">{badge}</span>}
        {soldOut && <span className="kss-tag kss-tag-warn absolute left-1.5 top-1.5 z-[1]">Stok habis</span>}
      </span>
      <div className="flex flex-1 flex-col px-2.5 pb-2 pt-2 sm:px-3">
        <Name className="line-clamp-2 min-h-[2.9em] font-sans text-card-name text-ink">
          <Link
            transitionTypes={NAV_FORWARD}
            href={href}
            className="kss-focusable after:absolute after:inset-0 after:rounded-md after:content-[''] group-hover:underline"
          >
            {name}
          </Link>
        </Name>
        <Price value={priceIdr} className="mt-1 text-price text-ink" />
        <RatingLine rating={rating} soldLabel={soldLabel} />
        <div className="relative z-[1] mt-auto flex items-center justify-between gap-2 pt-1.5">
          {tokopediaUrl ? (
            <a
              href={tokopediaUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              aria-label={`${soldOut ? 'Lihat' : 'Beli'} ${name} di Tokopedia (tab baru)`}
              data-tokopedia
              className="kss-focusable inline-flex min-h-11 min-w-0 items-center gap-1 rounded-full text-meta font-semibold text-tokopedia hover:underline"
            >
              <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-tokopedia-brand" />
              Tokopedia
              <ArrowUpRight aria-hidden className="h-3.5 w-3.5 shrink-0" />
            </a>
          ) : (
            <span />
          )}
          <AddToCartButton iconOnly disabled={soldOut} product={cart} />
        </div>
      </div>
    </article>
  );
}

export function ProductCard({ product }: { product: PublicMarketplaceProduct }) {
  return (
    <ProductCardShell
      href={`/toko/${product.slug}`}
      name={product.name}
      image={product.image}
      priceIdr={product.priceIdr}
      rating={product.rating}
      soldLabel={product.soldLabel}
      soldOut={product.stock === 'out_of_stock'}
      tokopediaUrl={product.tokopediaUrl}
      cart={{
        id: product.id,
        slug: product.slug,
        name: product.name,
        unitPrice: product.priceIdr,
        tokopediaUrl: product.tokopediaUrl,
        image: product.image,
      }}
    />
  );
}
