import React, { Suspense } from 'react';
import { cacheLife, cacheTag } from 'next/cache';
import { ExternalLink } from 'lucide-react';
import {
  getMarketplaceEtalase,
  getMarketplaceMeta,
  getMarketplaceProducts,
} from '@/lib/marketplace/server';
import { getPaketItems } from '@/lib/catalog/server';
import { CATALOG_PAGE_SIZE } from '@/lib/catalog/search';
import { getContent } from '@/lib/content/get';
import { isLive, todayWib } from '@/lib/content/schedule';
import { PromoBanner } from './PromoBanner';
import { TokoCatalog, TokoCatalogFromUrl } from './TokoCatalog';

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });

/** Bagian yang bergantung pada tanggal hari ini: banner aktif dan umur data. Satu cache untuk keduanya. */
async function getTimeBound(lastSuccessAt: string) {
  'use cache';
  cacheTag('content:promo.banners');
  cacheLife('hours');
  const today = todayWib();
  const banners = (await getContent('promo.banners')).filter(
    (banner) => banner.placement !== 'home' && isLive(banner, today)
  );
  return { banners, stale: Date.now() - Date.parse(lastSuccessAt) > 72 * 36e5 };
}

export async function TokoView({ activeEtalaseSlug }: { activeEtalaseSlug?: string }) {
  const products = getMarketplaceProducts();
  const etalase = getMarketplaceEtalase();
  const meta = getMarketplaceMeta();
  const { banners: live, stale } = await getTimeBound(meta.lastSuccessAt);
  const [contact, copy, paket] = await Promise.all([getContent('site.contact'), getContent('site.copy'), getPaketItems()]);
  const banners = live.map((banner) => ({
    id: banner.id,
    image: banner.media.desktop,
    alt: banner.media.alt,
    href: banner.href,
    illustration: banner.media.kind === 'illustration',
  }));
  const activeShelf = etalase.find((shelf) => shelf.slug === activeEtalaseSlug);
  // Hanya halaman pertama yang ikut di HTML; daftar lengkap diunduh katalog saat dibutuhkan.
  const scoped = activeShelf ? products.filter((product) => product.etalaseIds.includes(activeShelf.id)) : products;
  const catalog = {
    products: scoped.slice(0, CATALOG_PAGE_SIZE),
    productCount: scoped.length,
    paket: activeEtalaseSlug ? [] : paket,
    etalase,
    activeEtalaseSlug,
    banner:
      !activeEtalaseSlug && banners.length > 0 ? (
        <div className="mt-6 md:mx-auto md:max-w-2xl">
          <PromoBanner banners={banners} />
        </div>
      ) : null,
  };

  const stats = [
    { label: 'Produk tampil', value: String(products.length) },
    { label: 'Data per', value: formatDate(meta.lastSuccessAt) },
  ];

  return (
    <div>
      <header>
        <div className="kss-container flex flex-col gap-2 pb-1 pt-4 sm:gap-4 sm:pb-2 sm:pt-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="kss-eyebrow max-sm:hidden">Toko KSS di Tokopedia</p>
            <h1 className="text-h1-page text-balance text-ink sm:mt-2">
              {activeShelf ? activeShelf.name : copy['toko.title']}
            </h1>
            <dl className="mt-1 flex flex-wrap gap-x-4 gap-y-1 sm:mt-4 sm:gap-x-8 sm:gap-y-2">
              {stats.map((stat) => (
                <div key={stat.label} className="max-sm:flex max-sm:items-baseline max-sm:gap-1.5">
                  <dt className="kss-label text-zinc-500">{stat.label}</dt>
                  <dd className="kss-num text-meta text-ink sm:mt-1 sm:text-sm">{stat.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <a href={contact.tokopediaUrl} target="_blank" rel="noopener noreferrer" className="kss-btn-outline w-fit shrink-0 max-sm:hidden">
            Kunjungi toko di Tokopedia
            <ExternalLink aria-hidden className="h-3.5 w-3.5" />
          </a>
        </div>
      </header>

      <div className="kss-container space-y-3 py-2 sm:space-y-4 sm:py-4">
        {stale && (
          <p className="rounded-md border border-amber-700/30 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Harga terakhir diperbarui {formatDate(meta.lastSuccessAt)}. Cek Tokopedia untuk harga terkini.
          </p>
        )}
        <Suspense fallback={<TokoCatalog {...catalog} />}>
          <TokoCatalogFromUrl {...catalog} />
        </Suspense>
        <a href={contact.tokopediaUrl} target="_blank" rel="noopener noreferrer" className="kss-btn-outline h-11 w-full sm:hidden">
          Kunjungi toko di Tokopedia
          <ExternalLink aria-hidden className="h-3.5 w-3.5" />
        </a>
        <p className="border-t border-line pt-4 text-meta text-zinc-500">
          Harga normal toko dan stok mengikuti listing Tokopedia pada tanggal data di atas. Harga di Tokopedia
          dapat berbeda karena promo.
        </p>
      </div>
    </div>
  );
}
