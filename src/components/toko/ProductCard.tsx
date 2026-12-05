import React from 'react';
import Link from 'next/link';
import { ExternalLink, Star } from 'lucide-react';
import { MediaImage } from '@/components/ui/MediaImage';
import { Price } from '@/components/ui/Price';
import type { PublicMarketplaceProduct } from '@/lib/marketplace/types';
import { AddToCartButton } from './AddToCartButton';
import { NAV_FORWARD } from '@/lib/motion';

export const formatRating = (value: number) =>
  value.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function RatingLine({ rating, soldLabel }: { rating: number; soldLabel: string }) {
  return (
    <p className="flex items-center gap-1 text-meta text-zinc-500">
      <Star aria-hidden className="h-3 w-3 fill-amber-500 text-amber-500" />
      <span className="sr-only">Rating </span>
      <span className="kss-num">{formatRating(rating)}</span>
      <span aria-hidden>·</span>
      <span className="kss-num">{soldLabel}</span> terjual
    </p>
  );
}

export function ProductCard({ product }: { product: PublicMarketplaceProduct }) {
  const soldOut = product.stock === 'out_of_stock';

  return (
    <article className="kss-depth-in kss-zoom flex min-w-0 flex-col rounded-md border border-line bg-white p-3">
      <Link transitionTypes={NAV_FORWARD} href={`/toko/${product.slug}`} className="kss-focusable group block">
        <div className={`relative aspect-square overflow-hidden rounded-md bg-zinc-100 ${soldOut ? 'opacity-60' : ''}`}>
          <span data-zoom className="absolute inset-0 block">
            <MediaImage
              src={product.image}
              alt=""
              sizes="(min-width:1280px) 290px, (min-width:640px) 30vw, 46vw"
              className="object-contain"
              fallbackLabel="Foto menyusul"
            />
          </span>
          {soldOut && <span className="kss-tag kss-tag-warn absolute left-1.5 top-1.5">Stok habis</span>}
        </div>
        <h3 className="mt-2 line-clamp-2 min-h-[2.5rem] text-sm leading-snug text-zinc-900 group-hover:underline">
          {product.name}
        </h3>
      </Link>

      <div className="mt-1">
        <Price value={product.priceIdr} className="text-base text-zinc-950" />
        <RatingLine rating={product.rating} soldLabel={product.soldLabel} />
      </div>

      <div className="mt-auto flex gap-1.5 pt-3">
        <a
          href={product.tokopediaUrl}
          target="_blank"
          rel="noopener noreferrer nofollow"
          aria-label={`${soldOut ? 'Lihat' : 'Beli'} ${product.name} di Tokopedia (tab baru)`}
          className="kss-btn-tokopedia h-11 min-w-0 flex-1 gap-1 px-2 text-meta"
        >
          <span className="truncate">Tokopedia</span>
          <ExternalLink aria-hidden className="h-3.5 w-3.5 shrink-0" />
        </a>
        <AddToCartButton
          iconOnly
          disabled={soldOut}
          product={{
            id: product.id,
            slug: product.slug,
            name: product.name,
            unitPrice: product.priceIdr,
            tokopediaUrl: product.tokopediaUrl,
            image: product.image,
          }}
        />
      </div>
    </article>
  );
}
