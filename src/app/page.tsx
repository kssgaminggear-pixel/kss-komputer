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
import { getContent } from '@/lib/content/get';
import { getHomeBanners, getLiveHero } from '@/lib/content/live';
import type { HeroFact, HeroSlide } from '@/lib/content/types';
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

/** Fakta jasa mengikuti tujuan tombol utama, jadi tetap benar saat tautan slide diganti admin. */
function heroFacts(slides: HeroSlide[], services: ReturnType<typeof getPublicServices>) {
  const facts: Record<string, HeroFact> = {};
  for (const slide of slides) {
    const service = services.find((item) => slide.primary.href === `/jasa/${item.slug}`);
    if (service) facts[slide.id] = { duration: service.duration, priceFrom: service.price };
  }
  return facts;
}

export default async function HomePage() {
  const services = getPublicServices().filter((service) => service.isActive);
  const [hero, banners, faq] = await Promise.all([getLiveHero(), getHomeBanners(), getContent('site.faq')]);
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
        {hero.length > 0 && (
          // key: jumlah atau urutan slide berubah → hitungan carousel mulai dari awal.
          <HeroCarousel key={hero.map((slide) => slide.id).join()} slides={hero} facts={heroFacts(hero, services)} />
        )}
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
          banners={banners}
          totalProducts={totalProducts}
        />
        <HomeFaqMosaic faqs={faq.service} />
        <HomeClosing />
      </div>
    </PageShell>
  );
}
