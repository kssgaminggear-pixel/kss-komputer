import React from 'react';
import { HeroCarousel } from '@/components/home/HeroCarousel';
import { HomeTrust } from '@/components/home/HomeTrust';
import { HomeServices } from '@/components/home/HomeServices';
import { HomePackages } from '@/components/home/HomePackages';
import { HomeBedahPc } from '@/components/home/HomeBedahPc';
import { HomeProcess } from '@/components/home/HomeProcess';
import { HomeShop } from '@/components/home/HomeShop';
import { HomeFaqMosaic } from '@/components/home/HomeFaqMosaic';
import { HomeClosing } from '@/components/home/HomeClosing';
import { PageShell } from '@/components/ui/PageShell';
import { getHomeCatalog, getPaketItems } from '@/lib/catalog/server';
import { buildStaticHomeContent } from '@/lib/content/static';
import { getMarketplaceEtalase, getMarketplaceProducts } from '@/lib/marketplace/server';
import { getPublicServices } from '@/lib/server-catalog';

/** Unggulan, satu menengah, dan tertinggi, urut harga agar rentang pilihan langsung terlihat. */
function pickPackages() {
  const all = getPaketItems().sort((a, b) => a.priceIdr - b.priceIdr);
  const featured = all.find((item) => item.featured) ?? all[0];
  const others = all.filter((item) => item !== featured);
  return [featured, others[Math.floor((others.length - 1) / 2)], others[others.length - 1]]
    .filter(Boolean)
    .sort((a, b) => a.priceIdr - b.priceIdr);
}

/** Etalase terbesar, masing-masing disampuli foto produk terlarisnya. */
function pickShelves() {
  const products = [...getMarketplaceProducts()].sort((a, b) => b.sold - a.sold);
  const used = new Set<string>();
  return [...getMarketplaceEtalase()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)
    .map((shelf) => {
      const cover = products.find((product) => product.etalaseIds.includes(shelf.id) && !used.has(product.image));
      if (cover) used.add(cover.image);
      return { id: shelf.id, slug: shelf.slug, name: shelf.name, count: shelf.count, image: cover?.image };
    });
}

export default function HomePage() {
  const services = getPublicServices().filter((service) => service.isActive);
  const content = buildStaticHomeContent(services);
  // "Paling Dicari" paling depan, lalu layanan berlabel, lalu urutan data.
  const rank = (service: (typeof services)[number]) =>
    service.badge === 'Paling Dicari' ? 0 : service.popular || service.badge ? 1 : 2;
  const featured = [...services]
    .sort((a, b) => rank(a) - rank(b))
    .map(({ slug, title, duration, price, badge }) => ({ slug, title, duration, price, badge }));
  const totalPackages = getPaketItems().length;
  const totalProducts = getMarketplaceProducts().length;

  return (
    <PageShell>
      <div className="flex min-h-screen flex-col">
        {content.hero.length > 0 && <HeroCarousel slides={content.hero} facts={content.heroFacts} />}
        <HomeTrust />
        <HomeServices services={featured} total={services.length} />
        <HomePackages paket={pickPackages()} total={totalPackages} />
        <HomeBedahPc services={services} />
        <HomeProcess
          stats={[
            { value: String(services.length), label: 'layanan jasa' },
            { value: String(totalPackages), label: 'paket PC siap pakai' },
            { value: totalProducts.toLocaleString('id-ID'), label: 'produk di Toko' },
            { value: '24 jam', label: 'stress test rakitan' },
          ]}
        />
        <HomeShop
          produk={getHomeCatalog(8).produk}
          shelves={pickShelves()}
          banners={content.banners}
          totalProducts={totalProducts}
        />
        <HomeFaqMosaic faqs={content.faq} />
        <HomeClosing />
      </div>
    </PageShell>
  );
}
