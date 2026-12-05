import React from 'react';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { MediaImage } from '@/components/ui/MediaImage';
import { Price } from '@/components/ui/Price';
import { Morph } from '@/components/ui/Morph';
import { PcbLines } from '@/components/ui/PcbLines';
import { AddToCartButton } from '@/components/toko/AddToCartButton';
import { RatingLine } from '@/components/toko/ProductCard';
import type { CatalogItem, CatalogPaketItem, CatalogProdukItem } from '@/lib/catalog/types';
import { NAV_FORWARD } from '@/lib/motion';

const CARD =
  'kss-depth-in kss-zoom flex h-full min-w-0 flex-col overflow-hidden rounded-md border border-line bg-white hover:shadow-float';
const NAME = 'mt-2 line-clamp-2 min-h-10 text-body-sm font-medium leading-5 text-ink group-hover:underline';

/** `highlight` memberi bingkai orange; pakai untuk satu kartu saja agar tetap menonjol. */
export function CatalogCard({
  item,
  highlight = false,
  heading = 'h4',
  wide = false,
  lcp = false,
}: {
  item: CatalogItem;
  highlight?: boolean;
  /** Tingkat judul kartu mengikuti judul kelompok di atasnya. */
  heading?: 'h3' | 'h4';
  /** Kartu paket lebar dengan foto 4:3 (dipakai di halaman daftar paket). */
  wide?: boolean;
  /** Hanya untuk kartu pertama yang terlihat di halaman. */
  lcp?: boolean;
}) {
  return item.kind === 'paket' ? (
    <PaketCard item={item} highlight={highlight} wide={wide} lcp={lcp} Name={heading} />
  ) : (
    <ProdukCard item={item} lcp={lcp} Name={heading} />
  );
}

/** Paket hanya menampilkan harga total dan tidak masuk keranjang eceran. */
function PaketCard({
  item,
  highlight,
  wide,
  lcp,
  Name,
}: {
  item: CatalogPaketItem;
  highlight: boolean;
  wide: boolean;
  lcp: boolean;
  Name: 'h3' | 'h4';
}) {
  return (
    <article className={`${CARD} relative`}>
      {/* Bingkai di lapisan atas agar tidak tertutup bidang foto. */}
      {highlight && <span aria-hidden className="kss-ring-selected pointer-events-none absolute inset-0 z-10 rounded-md" />}
      <Link transitionTypes={NAV_FORWARD} href={item.href} className="kss-focusable group flex h-full flex-col">
        {/* Foto unit asli hanya 240px, jadi tidak dibentangkan memenuhi kartu. */}
        <span
          className={`relative flex items-center justify-center overflow-hidden bg-block-ink ${wide ? 'aspect-[4/3]' : 'aspect-square'}`}
        >
          <PcbLines className="inset-0 h-full w-full text-white/15" />
          <span data-zoom className="absolute inset-0 flex items-center justify-center">
            {/* Nama memakai slug dari tautan agar sama dengan halaman detail. */}
            <Morph name={`paket-${item.href.split('/').pop()}`}>
              <span
                className={`relative block aspect-[4/5] overflow-hidden rounded-sm ${wide ? 'h-[90%] max-h-[290px]' : 'w-[min(70%,170px)]'}`}
              >
                <MediaImage src={item.image} alt="" sizes={wide ? '240px' : '170px'} fallbackLabel="Foto menyusul" lcp={lcp} />
              </span>
            </Morph>
          </span>
          <span className="kss-tag kss-tag-on-dark absolute left-2 top-2">PC siap pakai</span>
        </span>
        <div className={`flex flex-1 flex-col ${wide ? 'p-4' : 'p-3'}`}>
          <Name className={wide ? 'text-title text-ink group-hover:underline' : `font-sans ${NAME}`}>{item.name}</Name>
          <span className="mt-2 flex flex-wrap gap-1">
            {item.specs.map((spec) => (
              <span key={spec} className="kss-spec-pill">{spec}</span>
            ))}
          </span>
          <span className="mt-auto block pt-3">
            <span className="kss-label block text-zinc-500">{item.priceLabel}</span>
            <Price value={item.priceIdr} className={`text-ink ${wide ? 'text-2xl' : 'text-base'}`} />
            <span className={`kss-btn-dark w-full px-2 ${wide ? 'mt-3 h-11' : 'mt-2 h-9 text-meta'}`}>Lihat detail</span>
          </span>
        </div>
      </Link>
    </article>
  );
}

function ProdukCard({ item, lcp, Name }: { item: CatalogProdukItem; lcp: boolean; Name: 'h3' | 'h4' }) {
  const soldOut = item.stock === 'out_of_stock';
  return (
    <article className={CARD}>
      <Link transitionTypes={NAV_FORWARD} href={item.href} className="kss-focusable group block">
        <span className={`relative block aspect-square overflow-hidden bg-white ${soldOut ? 'opacity-60' : ''}`}>
          <Morph name={`produk-${item.slug}`}>
            <span className="absolute inset-0 block">
              <span data-zoom className="absolute inset-0 block">
                <MediaImage
                  src={item.image}
                  alt=""
                  sizes="(min-width:1280px) 300px, (min-width:768px) 33vw, 50vw"
                  className="object-contain"
                  lcp={lcp}
                  fallbackLabel="Foto menyusul"
                />
              </span>
            </span>
          </Morph>
          {soldOut && <span className="kss-tag kss-tag-warn absolute left-2 top-2">Stok habis</span>}
        </span>
        <div className="px-3">
          <Name className={`font-sans ${NAME}`}>{item.name}</Name>
        </div>
      </Link>
      <div className="flex flex-1 flex-col px-3 pb-3">
        <div className="mt-auto pt-2">
          <Price value={item.priceIdr} className="text-lg text-ink" />
          <RatingLine rating={item.rating} soldLabel={item.soldLabel} />
        </div>
        <div className="mt-2 flex justify-end gap-1.5">
          {item.tokopediaUrl && (
            <a
              href={item.tokopediaUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              aria-label={`${soldOut ? 'Lihat' : 'Beli'} ${item.name} di Tokopedia (tab baru)`}
              className="kss-btn-tokopedia h-11 min-w-0 flex-1 gap-1 px-2 text-meta"
            >
              <span className="truncate">Tokopedia</span>
              <ExternalLink aria-hidden className="h-3.5 w-3.5 shrink-0" />
            </a>
          )}
          <AddToCartButton
            iconOnly
            disabled={soldOut}
            product={{
              id: item.productId,
              slug: item.slug,
              name: item.name,
              unitPrice: item.priceIdr,
              tokopediaUrl: item.tokopediaUrl ?? '',
              image: item.image,
            }}
          />
        </div>
      </div>
    </article>
  );
}
