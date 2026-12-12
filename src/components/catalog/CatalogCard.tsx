import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { MediaImage } from '@/components/ui/MediaImage';
import { Price } from '@/components/ui/Price';
import { Morph } from '@/components/ui/Morph';
import { ProductCardShell } from '@/components/toko/ProductCard';
import type { CatalogItem, CatalogPaketItem, CatalogProdukItem } from '@/lib/catalog/types';
import { NAV_FORWARD } from '@/lib/motion';

/** `highlight` menandai satu kartu dengan badge "Unggulan" (tanpa bingkai orange yang bersaing dengan tombol). */
export function CatalogCard({
  item,
  highlight = false,
  heading = 'h4',
  wide = false,
  lcp = false,
  featured = false,
}: {
  item: CatalogItem;
  highlight?: boolean;
  /** Tingkat judul kartu mengikuti judul kelompok di atasnya. */
  heading?: 'h3' | 'h4';
  /** Kartu paket lebar dengan foto 4:3 (dipakai di halaman daftar paket). */
  wide?: boolean;
  /** Hanya untuk kartu pertama yang terlihat di halaman. */
  lcp?: boolean;
  /** Kartu paket horizontal (foto kiri, isi kanan) mulai layar sm; untuk satu kartu utama. */
  featured?: boolean;
}) {
  return item.kind === 'paket' ? (
    <PaketCard item={item} highlight={highlight} wide={wide || featured} featured={featured} lcp={lcp} Name={heading} />
  ) : (
    <ProdukCard item={item} lcp={lcp} Name={heading} wide={wide} />
  );
}

/** Paket hanya menampilkan harga total dan tidak masuk keranjang eceran. */
function PaketCard({
  item,
  highlight,
  wide,
  featured,
  lcp,
  Name,
}: {
  item: CatalogPaketItem;
  highlight: boolean;
  wide: boolean;
  featured: boolean;
  lcp: boolean;
  Name: 'h3' | 'h4';
}) {
  return (
    <article className="kss-depth-in kss-zoom kss-product-card relative flex h-full flex-col">
      <Link transitionTypes={NAV_FORWARD} href={item.href} className={`kss-focusable group flex h-full flex-col ${featured ? 'sm:flex-row' : ''}`}>
        {/* Foto unit asli kecil (±240px): ditampilkan sebesar mungkin tanpa dibentangkan sampai buram. */}
        <span className={`relative flex items-end justify-center overflow-hidden kss-photo-stage border-b border-line-soft ${wide ? (featured ? 'aspect-[4/3]' : 'aspect-square sm:aspect-[4/3]') : 'aspect-square'} ${featured ? 'sm:w-5/12 sm:shrink-0' : ''}`}>
          <span data-zoom className="absolute inset-0 flex items-end justify-center pt-6">
            {/* Nama memakai slug dari tautan agar sama dengan halaman detail. */}
            <Morph name={`paket-${item.href.split('/').pop()}`}>
              <span className={`relative block aspect-[4/5] ${wide ? 'h-[92%] max-h-[300px]' : 'h-[88%] max-h-[300px]'}`}>
                <MediaImage src={item.image} alt="" sizes={wide ? '264px' : '200px'} className="object-contain object-bottom" fallbackLabel="Foto menyusul" lcp={lcp} />
              </span>
            </Morph>
          </span>
          <span className="absolute left-2 top-2 flex gap-1">
            <span className="kss-tag kss-tag-soft">PC siap pakai</span>
            {highlight && <span className="kss-tag kss-tag-accent">Unggulan</span>}
          </span>
        </span>
        <div className={`flex flex-1 flex-col ${wide ? (featured ? 'p-4' : 'p-3 sm:p-4') : 'p-3'} ${featured ? 'sm:justify-center sm:p-6' : ''}`}>
          <Name className={`font-sans text-ink transition-colors group-hover:text-orange-800 ${wide ? (featured ? 'text-title' : 'line-clamp-2 min-h-[2.9em] text-card-name font-medium sm:line-clamp-none sm:min-h-0 sm:text-title sm:font-normal') : 'line-clamp-2 min-h-[2.9em] text-card-name font-medium'}`}>
            {item.name}
          </Name>
          <span className="mt-2 flex flex-wrap gap-1">
            {item.specs.map((spec) => (
              <span key={spec} className="kss-spec-pill">{spec}</span>
            ))}
          </span>
          <span className={`block pt-3 ${featured ? 'sm:mt-4 sm:max-w-[280px]' : 'mt-auto'}`}>
            <span className="block text-meta text-zinc-500">{item.priceLabel}</span>
            <Price value={item.priceIdr} className={`text-ink ${wide ? (featured ? 'text-price-xl' : 'text-price sm:text-price-xl') : 'text-price'}`} />
            <span className={`kss-btn-dark w-full gap-1.5 px-2 transition-[background-color,gap] duration-200 group-hover:gap-2.5 group-hover:bg-zinc-800 ${wide ? (featured ? 'mt-3 h-11' : 'mt-2 h-10 text-meta sm:mt-3 sm:h-11 sm:text-base') : 'mt-2 h-10 text-meta'}`}>Lihat detail<ArrowRight aria-hidden className="h-4 w-4" /></span>
          </span>
        </div>
      </Link>
    </article>
  );
}

function ProdukCard({ item, lcp, Name, wide }: { item: CatalogProdukItem; lcp: boolean; Name: 'h3' | 'h4'; wide: boolean }) {
  return (
    <ProductCardShell
      frame={wide ? 'wide' : 'square'}
      badge={wide ? 'Produk Toko' : undefined}
      href={item.href}
      name={item.name}
      image={item.image}
      priceIdr={item.priceIdr}
      rating={item.rating}
      soldLabel={item.soldLabel}
      soldOut={item.stock === 'out_of_stock'}
      tokopediaUrl={item.tokopediaUrl}
      lcp={lcp}
      Name={Name}
      media={(photo) => (
        <Morph name={`produk-${item.slug}`}>
          <span className="absolute inset-0 block">{photo}</span>
        </Morph>
      )}
      cart={{
        id: item.productId,
        slug: item.slug,
        name: item.name,
        unitPrice: item.priceIdr,
        tokopediaUrl: item.tokopediaUrl ?? '',
        image: item.image,
      }}
    />
  );
}
