import React from 'react';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { CatalogCard } from '@/components/catalog/CatalogCard';
import { ChapterHeader } from '@/components/ui/ChapterHeader';
import { MediaImage } from '@/components/ui/MediaImage';
import type { CatalogProdukItem } from '@/lib/catalog/types';
import type { PromoBanner } from '@/lib/content/types';
import { NAV_FORWARD } from '@/lib/motion';

export interface HomeShelf {
  id: string;
  slug: string;
  name: string;
  count: number;
  image?: string;
}

export interface HomeShopProps {
  produk: CatalogProdukItem[];
  shelves: HomeShelf[];
  banners: PromoBanner[];
  totalProducts: number;
  number: string;
}

/** Nama etalase Tokopedia berhuruf besar semua; dirapikan hanya untuk tampilan. */
const shelfName = (name: string) =>
  name
    .toLocaleLowerCase('id-ID')
    .replace(/(^|\s)\p{L}/gu, (letter) => letter.toLocaleUpperCase('id-ID'))
    .replace(/\b(Pc|Ssd|Ram|Vga|Psu|Hdd)\b/g, (word) => word.toUpperCase())
    .replace(' - ', ' ');

/** Toko tanpa state klien: pencarian adalah form GET ke /toko. */
export function HomeShop({ produk, shelves, banners, totalProducts, number }: HomeShopProps) {
  return (
    <section id="toko-kss" aria-labelledby="judul-toko" className="kss-block-steel kss-wave-top mt-3.5 scroll-mt-20 py-6 md:mt-6 lg:py-20">
      <div className="kss-container">
        <ChapterHeader
          number={number}
          label="Toko"
          id="judul-toko"
          title="Komponen dan aksesoris"
          action={
            <form action="/toko" role="search" className="flex w-full gap-2 md:w-[26rem]">
              <label className="relative flex-1">
                <span className="sr-only">Cari produk di Toko</span>
                <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="search"
                  name="q"
                  placeholder="Cari di Toko"
                  className="h-12 w-full rounded-full border border-line bg-white pl-11 pr-4 text-base text-ink placeholder:text-zinc-500 sm:text-sm"
                />
              </label>
              <button type="submit" className="kss-btn-dark h-12 px-5">
                Cari
              </button>
            </form>
          }
        />

        {banners.length > 0 && (
          <ul className="kss-reveal mt-6 flex snap-x snap-mandatory gap-3 overflow-x-auto lg:mt-10">
            {banners.map((banner) => (
              <li key={banner.id} className={`relative shrink-0 snap-center ${banners.length > 1 ? 'w-[92%]' : 'w-full'}`}>
                <Link
                  transitionTypes={NAV_FORWARD}
                  href={banner.href}
                  className="kss-focusable relative block aspect-[2/1] overflow-hidden rounded-lg"
                >
                  <MediaImage src={banner.media.desktop} alt={banner.media.alt} sizes="(min-width: 1280px) 1216px, 100vw" />
                  {banner.media.kind === 'illustration' && (
                    <span className="kss-tag kss-tag-on-dark absolute left-3 top-3">Ilustrasi</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}

        <nav aria-label="Kategori toko" className="mt-4">
          <ul className="-mx-4 flex gap-3 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
            {shelves.map((shelf) => (
              <li key={shelf.id} className="w-32 shrink-0 sm:w-auto">
                <Link
                  transitionTypes={NAV_FORWARD}
                  href={`/toko/etalase/${shelf.slug}`}
                  className="kss-focusable kss-zoom group block h-full overflow-hidden rounded-md bg-white"
                >
                  <span className="relative block aspect-square overflow-hidden">
                    <span data-zoom className="absolute inset-0">
                      <MediaImage src={shelf.image} alt="" sizes="(min-width: 1024px) 200px, 128px" className="object-contain" />
                    </span>
                  </span>
                  <span className="block border-t border-line px-3 py-2">
                    <span className="line-clamp-2 text-body-sm font-semibold leading-tight text-ink group-hover:underline">
                      {shelfName(shelf.name)}
                    </span>
                    <span className="kss-num mt-0.5 block text-meta text-zinc-500">{shelf.count} produk</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <h3 className="mt-8 text-h3 text-ink lg:mt-12">Produk terlaris</h3>
        <ul className="kss-rail mt-3 *:w-[58%] sm:grid-cols-4 sm:gap-4 sm:*:w-auto">
          {produk.map((item) => (
            <li key={item.key}>
              <CatalogCard item={item} />
            </li>
          ))}
        </ul>

        <div className="mt-8 flex justify-center">
          <Link transitionTypes={NAV_FORWARD} href="/toko" className="kss-btn-dark h-12 px-6 text-sm">
            Lihat {totalProducts.toLocaleString('id-ID')} produk di Toko
            <ArrowRight aria-hidden className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
