'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ChevronDown, LayoutGrid, Search, SlidersHorizontal, X } from 'lucide-react';
import { MediaImage } from '@/components/ui/MediaImage';
import { Sheet } from '@/components/ui/Sheet';
import { SortMenu } from '@/components/catalog/SortMenu';
import { SORT_OPTIONS, isSortValue, type SortValue } from '@/lib/marketplace/search';
import type { PublicEtalase, PublicMarketplaceProduct } from '@/lib/marketplace/types';
import { toProdukItem } from '@/lib/catalog/produk';
import {
  CATALOG_PAGE_SIZE as PAGE_SIZE,
  JENIS_OPTIONS,
  filterCatalog,
  isJenis,
  searchText,
  sortCatalog,
  type Jenis,
} from '@/lib/catalog/search';
import { onceJson } from '@/lib/once-json';
import type { CatalogItem, CatalogPaketItem } from '@/lib/catalog/types';
import { CatalogCard } from '@/components/catalog/CatalogCard';

const TOP_SHELVES = 8;

/** Sampul etalase (foto produk toko) disusun di server; kunci = id etalase. */
const CoverContext = createContext<Record<string, string>>({});
export function EtalaseCovers({ covers, children }: { covers: Record<string, string>; children: React.ReactNode }) {
  return <CoverContext.Provider value={covers}>{children}</CoverContext.Provider>;
}
const loadProducts = onceJson<PublicMarketplaceProduct[]>('/api/toko-index');
/** Mulai mengunduh saat kotak cari atau urutan disentuh; kegagalan ditangani saat daftar dipakai. */
const preloadProducts = () => void loadProducts().catch(() => {});
const CHIP =
  'inline-flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-[13px] font-semibold transition-colors';
const chipTone = (active: boolean) =>
  active ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:border-ink';

export interface TokoCatalogProps {
  /** Halaman pertama saja (urutan terlaris). */
  products: PublicMarketplaceProduct[];
  /** Jumlah semua produk di halaman ini, termasuk yang belum diunduh. */
  productCount: number;
  /** Kosong di halaman etalase: etalase hanya berisi produk. */
  paket: CatalogPaketItem[];
  etalase: PublicEtalase[];
  activeEtalaseSlug?: string;
  /** Banner promo, tampil di bawah deretan barang pertama. */
  banner?: React.ReactNode;
}

interface Filters {
  q: string;
  sort: SortValue;
  jenis: Jenis;
}

const DEFAULT_FILTERS: Filters = { q: '', sort: 'terlaris', jenis: 'semua' };

function toQuery(filters: Filters): string {
  const params = new URLSearchParams();
  if (filters.jenis !== 'semua') params.set('jenis', filters.jenis);
  if (filters.q) params.set('q', filters.q);
  if (filters.sort !== 'terlaris') params.set('sort', filters.sort);
  const query = params.toString();
  return query ? `?${query}` : '';
}

/** Filter disimpan di URL agar bisa dibagikan dan mengikuti tombol kembali. */
export function TokoCatalogFromUrl(props: TokoCatalogProps) {
  const params = useSearchParams();
  const sort = params.get('sort');
  const jenis = params.get('jenis');
  return (
    <TokoCatalog
      {...props}
      filters={{
        q: params.get('q') ?? '',
        sort: isSortValue(sort) ? sort : 'terlaris',
        jenis: props.paket.length && isJenis(jenis) ? jenis : 'semua',
      }}
    />
  );
}

export function TokoCatalog({
  products: firstPage,
  productCount,
  paket,
  etalase,
  activeEtalaseSlug,
  banner,
  filters = DEFAULT_FILTERS,
}: TokoCatalogProps & { filters?: Filters }) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [sheet, setSheet] = useState(false);
  const covers = useContext(CoverContext);
  const activeShelf = etalase.find((shelf) => shelf.slug === activeEtalaseSlug);

  const [allProducts, setAllProducts] = useState<PublicMarketplaceProduct[] | null>(null);
  const [failed, setFailed] = useState(false);
  const searching = Boolean(filters.q) || filters.sort !== 'terlaris';
  const needsAll = filters.jenis !== 'paket' && (searching || limit > PAGE_SIZE);
  const waiting = needsAll && !allProducts;

  useEffect(() => {
    if (!waiting || failed) return;
    let active = true;
    loadProducts().then(
      (list) => active && setAllProducts(list),
      () => active && setFailed(true)
    );
    return () => {
      active = false;
    };
  }, [waiting, failed]);

  const products = allProducts ?? firstPage;
  const items = useMemo<CatalogItem[]>(() => [...paket, ...products.map(toProdukItem)], [paket, products]);
  const index = useMemo(() => {
    const names = new Map(etalase.map((shelf) => [shelf.id, shelf.name]));
    return new Map(items.map((item) => [item.key, searchText(item, names)]));
  }, [items, etalase]);

  const matches = useMemo(() => filterCatalog(items, index, filters.q), [items, index, filters.q]);

  const results = useMemo(() => {
    const scoped = matches.filter((item) => {
      if (activeShelf) return item.kind === 'produk' && item.etalaseIds.includes(activeShelf.id);
      return filters.jenis === 'semua' || item.kind === filters.jenis;
    });
    return sortCatalog(scoped, filters.sort);
  }, [matches, activeShelf, filters.jenis, filters.sort]);

  // Tanpa pencarian pada urutan bawaan, paket tampil sebagai kelompok tersendiri di atas produk.
  const grouped = !filters.q && filters.sort === 'terlaris' && filters.jenis === 'semua' && !activeShelf && paket.length > 0;
  const flat = grouped ? results.filter((item) => item.kind === 'produk') : results;
  const highlightKey = grouped || filters.jenis === 'paket' ? paket.find((item) => item.featured)?.key : undefined;

  // Sebelum daftar lengkap ada, jumlah diambil dari server; hasil cari atau urutan ditahan agar tidak keliru.
  const partial = !allProducts && filters.jenis !== 'paket';
  const holdResults = waiting && searching;
  const productTotal = partial ? productCount : flat.length;
  const resultTotal = partial ? productCount + (filters.jenis === 'semua' ? paket.length : 0) : results.length;
  const paketTotal = partial
    ? filters.jenis === 'semua'
      ? paket.length
      : 0
    : results.filter((item) => item.kind === 'paket').length;
  const countLabel =
    filters.jenis === 'paket'
      ? `${resultTotal} paket`
      : `${resultTotal - paketTotal} produk${paketTotal ? ` · ${paketTotal} paket` : ''}`;

  const update = (patch: Partial<Filters>) => {
    setLimit(PAGE_SIZE);
    setFailed(false);
    window.history.replaceState(null, '', `${window.location.pathname}${toQuery({ ...filters, ...patch })}`);
  };

  const shelfHref = (slug?: string) =>
    `${slug ? `/toko/etalase/${slug}` : '/toko'}${toQuery({ ...filters, jenis: 'semua' })}`;
  const popular = [...etalase].sort((a, b) => b.count - a.count).slice(0, TOP_SHELVES);
  const chips = activeShelf && !popular.includes(activeShelf) ? [activeShelf, ...popular] : popular;

  const jenisButtons = !activeShelf && paket.length > 0 && (
    <div role="group" aria-label="Jenis barang" className="flex flex-wrap gap-2">
      {JENIS_OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={filters.jenis === option.value}
          onClick={() => update({ jenis: option.value })}
          className={`${CHIP} ${chipTone(filters.jenis === option.value)}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );

  return (
    <div className="flex flex-col">
      <div className="sticky top-14 z-30 -mx-4 flex gap-2 bg-paper px-4 py-1.5 sm:mx-0 sm:px-0 md:top-16 lg:top-[106px]">
        <div className="relative min-w-0 flex-1">
          <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            value={filters.q}
            onChange={(event) => update({ q: event.target.value })}
            onFocus={preloadProducts}
            onKeyDown={(event) => event.key === 'Escape' && update({ q: '' })}
            placeholder="Cari di Toko"
            aria-label="Cari di toko KSS Komputer"
            className="h-12 w-full rounded-full border border-line bg-white pl-11 pr-4 text-base text-ink placeholder:text-zinc-500 sm:text-sm"
          />
        </div>
        <SortMenu
          value={filters.sort}
          options={SORT_OPTIONS}
          onChange={(sort: SortValue) => update({ sort })}
          onOpen={preloadProducts}
          className="hidden w-64 shrink-0 sm:block"
        />
        <button type="button" onClick={() => setSheet(true)} aria-haspopup="dialog" className={`${CHIP} h-12 sm:hidden ${chipTone(false)}`}>
          <SlidersHorizontal aria-hidden className="h-4 w-4" />
          Filter
        </button>
      </div>

      <nav aria-label="Etalase toko" className="mt-1 sm:mt-3">
        {/* Rak bergambar: chip bergeser di HP, kartu 1:1 mulai 640px. */}
        <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-3 sm:overflow-visible sm:px-0 md:grid-cols-5 lg:grid-cols-9">
          {activeShelf ? (
            <ShelfTile href={shelfHref()} name="Semua produk" />
          ) : (
            <ShelfTile href="/paket-rakitan" name="PC siap pakai" image={paket[0]?.image} />
          )}
          {chips.map((shelf) => (
            <ShelfTile
              key={shelf.id}
              href={shelfHref(shelf.slug)}
              name={shelf.name}
              count={shelf.count}
              image={covers[shelf.id]}
              active={shelf.slug === activeEtalaseSlug}
            />
          ))}
        </ul>
        <details className="group mt-1 max-sm:hidden lg:hidden">
          <summary className="inline-flex h-11 cursor-pointer list-none items-center gap-1.5 text-[13px] font-semibold text-ink underline decoration-line underline-offset-4 [&::-webkit-details-marker]:hidden">
            Semua etalase ({etalase.length})
            <ChevronDown aria-hidden className="h-4 w-4 transition-transform group-open:rotate-180" />
          </summary>
          <ul className="grid gap-x-6 rounded-lg border border-line bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
            {etalase.map((shelf) => (
              <li key={shelf.id}>
                <Link
                  href={shelfHref(shelf.slug)}
                  className="flex min-h-11 items-center justify-between gap-2 text-body-sm text-ink hover:underline"
                >
                  <span className="min-w-0">{shelf.name}</span>
                  <span className="kss-num text-meta text-zinc-500">{shelf.count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </details>
      </nav>

      {/* Desktop: sidebar filter di kiri; HP/tablet: chip dan laci Filter. */}
      <div className="lg:mt-4 lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:items-start lg:gap-6">
      <aside aria-label="Filter toko" className="hidden lg:sticky lg:top-44 lg:block" data-filter-sidebar>
        {jenisButtons && (
          <div className="border-b border-line pb-4 [&_button]:h-9 [&_button]:px-3.5 [&_button]:text-[13px]">
            <p className="mb-2 text-body-sm font-semibold text-ink">Jenis</p>
            {jenisButtons}
          </div>
        )}
        <div className="pt-4">
          <p className="mb-1 text-body-sm font-semibold text-ink">Etalase</p>
          <ul className="max-h-[calc(100svh-20rem)] overflow-y-auto pr-1">
            {activeShelf && (
              <li>
                <Link href={shelfHref()} className="flex min-h-9 items-center px-2 text-body-sm font-semibold text-ink hover:underline">
                  Semua produk
                </Link>
              </li>
            )}
            {etalase.map((shelf) => (
              <li key={shelf.id}>
                <Link
                  href={shelfHref(shelf.slug)}
                  aria-current={shelf.slug === activeEtalaseSlug ? 'page' : undefined}
                  className="flex min-h-9 items-center justify-between gap-2 rounded-md px-2 text-body-sm text-ink-soft hover:bg-paper-deep hover:text-ink aria-[current=page]:bg-ink aria-[current=page]:text-white"
                >
                  <span className="min-w-0 truncate">{shelf.name}</span>
                  <span className="kss-num text-meta opacity-80">{shelf.count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <div className="min-w-0">
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 sm:mt-3 lg:mt-0">
        {jenisButtons ? <div className="max-sm:hidden lg:hidden">{jenisButtons}</div> : <span />}
        <p aria-live="polite" className="kss-num text-meta text-zinc-500">
          {holdResults ? '' : countLabel}
        </p>
      </div>
      {(filters.q || filters.jenis !== 'semua' || activeShelf) && (
        <ul aria-label="Filter aktif" className="mt-2 flex flex-wrap gap-1.5" data-active-filters>
          {filters.q && (
            <li>
              <button type="button" onClick={() => update({ q: '' })} className="kss-chip h-9 gap-1.5">
                “{filters.q}”
                <X aria-hidden className="h-3.5 w-3.5" />
                <span className="sr-only">hapus pencarian</span>
              </button>
            </li>
          )}
          {filters.jenis !== 'semua' && (
            <li>
              <button type="button" onClick={() => update({ jenis: 'semua' })} className="kss-chip h-9 gap-1.5">
                {JENIS_OPTIONS.find((option) => option.value === filters.jenis)?.label}
                <X aria-hidden className="h-3.5 w-3.5" />
                <span className="sr-only">hapus filter jenis</span>
              </button>
            </li>
          )}
          {activeShelf && (
            <li>
              <Link href={shelfHref()} className="kss-chip h-9 gap-1.5">
                {activeShelf.name}
                <X aria-hidden className="h-3.5 w-3.5" />
                <span className="sr-only">hapus filter etalase</span>
              </Link>
            </li>
          )}
        </ul>
      )}

      <Sheet open={sheet} onClose={() => setSheet(false)} title="Filter">
        {sheet && (
          <div className="space-y-5">
            {jenisButtons}
            <fieldset>
              <legend className="kss-field-label">Urutkan</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {SORT_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={filters.sort === option.value}
                    onClick={() => update({ sort: option.value })}
                    className={`${CHIP} ${chipTone(filters.sort === option.value)}`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </fieldset>
            <div>
              <p className="kss-field-label">Semua etalase ({etalase.length})</p>
              <ul className="mt-1 max-h-[32svh] overflow-y-auto">
                {etalase.map((shelf) => (
                  <li key={shelf.id}>
                    <Link
                      href={shelfHref(shelf.slug)}
                      onClick={() => setSheet(false)}
                      className="flex min-h-11 items-center justify-between gap-2 text-body-sm text-ink"
                    >
                      <span className="min-w-0">{shelf.name}</span>
                      <span className="kss-num text-meta text-zinc-500">{shelf.count}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <button type="button" onClick={() => setSheet(false)} className="kss-btn-dark h-12 w-full">
              Lihat hasil
            </button>
          </div>
        )}
      </Sheet>

      {holdResults ? (
        <div className="mt-4 rounded-lg border border-dashed border-line bg-white p-8 text-center">
          <p role="status" className="text-sm text-ink-soft">
            {failed ? 'Daftar produk gagal dimuat. Periksa koneksi lalu coba lagi.' : 'Memuat daftar produk…'}
          </p>
          {failed && (
            <button type="button" onClick={() => setFailed(false)} className="kss-btn-outline mt-4">
              Coba lagi
            </button>
          )}
        </div>
      ) : results.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-line bg-white p-8 text-center">
          <p className="text-sm text-ink-soft">
            Tidak ada barang yang cocok{filters.q ? ` untuk "${filters.q}"` : ''}
            {activeShelf ? ' di etalase ini' : ''}.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => update(DEFAULT_FILTERS)} className="kss-btn-outline">
              <X aria-hidden className="h-3.5 w-3.5" />
              Hapus pencarian
            </button>
            {activeShelf && matches.length > 0 && (
              <Link href={shelfHref()} className="kss-btn-outline">
                Cari di semua etalase ({matches.length})
              </Link>
            )}
          </div>
        </div>
      ) : (
        <>
          {grouped && (
            <>
              <div className="mt-3 flex items-end justify-between gap-3 sm:mt-5">
                <h2 className="text-title text-ink">
                  PC siap pakai <span className="font-sans font-normal text-zinc-500">· harga total satu paket</span>
                </h2>
                <Link href="/paket-rakitan" className="kss-link shrink-0 text-body-sm">
                  Semua paket
                </Link>
              </div>
              <Grid items={paket} highlightKey={highlightKey} lcpFirst wide />
              {banner && <div className="lg:hidden">{banner}</div>}
              {banner && <div className="-order-1 hidden lg:block [&>div]:mt-0 [&>div]:mb-2 [&>div]:max-w-3xl">{banner}</div>}
              <h2 className="mt-8 text-title text-ink">Produk toko</h2>
            </>
          )}
          {!grouped && <h2 className="sr-only">Hasil</h2>}
          <Grid items={flat.slice(0, limit)} highlightKey={highlightKey} lcpFirst={!grouped} />
          {!grouped && banner}
          {waiting && failed ? (
            <div className="mt-6 flex flex-col items-center gap-3">
              <p role="status" className="text-sm text-ink-soft">
                Daftar produk gagal dimuat. Periksa koneksi lalu coba lagi.
              </p>
              <button type="button" onClick={() => setFailed(false)} className="kss-btn-outline h-12 px-6">
                Coba lagi
              </button>
            </div>
          ) : waiting ? (
            <p role="status" className="mt-6 text-center text-sm text-ink-soft">
              Memuat daftar produk…
            </p>
          ) : (
            productTotal > limit && (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={() => setLimit((value) => value + PAGE_SIZE)}
                  className="kss-btn-outline h-12 px-6"
                >
                  Muat lebih banyak ({productTotal - limit} lagi)
                </button>
              </div>
            )
          )}
        </>
      )}
      </div>
      </div>
    </div>
  );
}

function ShelfTile({
  href,
  name,
  count,
  image,
  active = false,
}: {
  href: string;
  name: string;
  count?: number;
  image?: string;
  active?: boolean;
}) {
  return (
    <li className="min-w-0 shrink-0">
      <Link
        href={href}
        aria-current={active ? 'page' : undefined}
        className={`kss-focusable kss-zoom flex h-11 items-center gap-2 overflow-hidden whitespace-nowrap rounded-full border pr-4 text-[13px] font-semibold sm:h-full sm:flex-col sm:items-stretch sm:gap-0 sm:whitespace-normal sm:rounded-md sm:pr-0 ${chipTone(active)} ${image ? 'pl-1.5 sm:pl-0' : 'pl-4 sm:pl-0'}`}
      >
        <span
          className={`relative block shrink-0 overflow-hidden rounded-sm bg-white sm:aspect-square sm:h-auto sm:w-full sm:rounded-none ${image ? 'h-8 w-8' : 'max-sm:hidden sm:bg-paper-deep'}`}
        >
          <span data-zoom className="absolute inset-0 block">
            {image && <MediaImage src={image} alt="" sizes="(min-width:640px) 140px, 32px" className="object-contain" />}
            {!image && <LayoutGrid aria-hidden className="absolute inset-0 m-auto h-4 w-4 text-ink" />}
          </span>
        </span>
        <span className="flex items-baseline gap-1.5 sm:flex-col sm:gap-0.5 sm:p-2 sm:text-meta sm:leading-tight">
          {name}
          {count !== undefined && <span className="kss-num font-normal opacity-70">{count}</span>}
        </span>
      </Link>
    </li>
  );
}

function Grid({
  items,
  highlightKey,
  lcpFirst = false,
  wide = false,
}: {
  items: CatalogItem[];
  highlightKey?: string;
  lcpFirst?: boolean;
  /** Kelompok paket: enam sejajar di layar lebar. */
  wide?: boolean;
}) {
  return (
    <ul className={`mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:gap-4 ${wide ? 'lg:grid-cols-3' : 'lg:grid-cols-4 xl:grid-cols-5'}`}>
      {items.map((item, index) => (
        <li key={item.key} className="min-w-0">
          <CatalogCard item={item} highlight={item.key === highlightKey} heading="h3" lcp={lcpFirst && index === 0} />
        </li>
      ))}
    </ul>
  );
}
