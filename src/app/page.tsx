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
import { HOME_SECTION_IDS, type HeroFact, type HeroSlide, type HomeSectionId } from '@/lib/content/types';
import { getMarketplaceEtalase, getMarketplaceProducts } from '@/lib/marketplace/server';
import { listServices } from '@/lib/catalog/live';
import type { PublicService } from '@/lib/data/repos/types';
import type { CatalogPaketItem } from '@/lib/catalog/types';

/** Unggulan, satu menengah, dan tertinggi, urut harga agar rentang pilihan langsung terlihat. */
function pickPackages(items: CatalogPaketItem[]) {
  const all = [...items].sort((a, b) => a.priceIdr - b.priceIdr);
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
function heroFacts(slides: HeroSlide[], services: PublicService[]) {
  const facts: Record<string, HeroFact> = {};
  for (const slide of slides) {
    const service = services.find((item) => slide.primary.href === `/jasa/${item.slug}`);
    if (service) facts[slide.id] = { duration: service.duration, priceFrom: service.price };
  }
  return facts;
}

/** Seksi yang diberi nomor bab, sesuai urutan tampilnya. */
const CHAPTERS: HomeSectionId[] = ['services', 'packages', 'bedah3d', 'process', 'shop', 'faq'];

export default async function HomePage() {
  const [services, hero, banners, faq, layout, copy, contact, paket, catalog, blocks] = await Promise.all([
    listServices(),
    getLiveHero(),
    getHomeBanners(),
    getContent('site.faq'),
    getContent('home.layout'),
    getContent('site.copy'),
    getContent('site.contact'),
    getPaketItems(),
    getHomeCatalog(8),
    getContent('home.blocks'),
  ]);
  // "Paling Dicari" paling depan, lalu layanan berlabel, lalu urutan data.
  const rank = (service: PublicService) =>
    service.badge === 'Paling Dicari' ? 0 : service.popular || service.badge ? 1 : 2;
  const featured = [...services]
    .sort((a, b) => rank(a) - rank(b))
    .map(({ slug, title, duration, price, badge }) => ({ slug, title, duration, price, badge }));
  const totalProducts = getMarketplaceProducts().length;

  // Seksi yang belum ada di susunan tersimpan tetap tampil di akhir.
  const listed = layout.sections.map((section) => section.id);
  const order = [
    ...layout.sections.filter((section) => section.visible).map((section) => section.id),
    ...HOME_SECTION_IDS.filter((id) => !listed.includes(id)),
  ];
  const chapters = order.filter((id) => CHAPTERS.includes(id));
  const number = (id: HomeSectionId) => String(chapters.indexOf(id) + 1).padStart(2, '0');

  const sections: Record<HomeSectionId, () => React.ReactNode> = {
    hero: () =>
      hero.length > 0 && (
        // key: jumlah atau urutan slide berubah → hitungan carousel mulai dari awal.
        <HeroCarousel key={hero.map((slide) => slide.id).join()} slides={hero} facts={heroFacts(hero, services)} />
      ),
    trust: () => <HomeTrust contact={contact} items={blocks.trust} />,
    services: () => (
      <HomeServices
        services={featured}
        total={services.length}
        number={number('services')}
        title={copy['home.services.title']}
        sub={copy['home.services.sub']}
      />
    ),
    packages: () => (
      <HomePackages
        paket={pickPackages(paket)}
        total={paket.length}
        number={number('packages')}
        title={copy['home.packages.title']}
      />
    ),
    bedah3d: () => <HomeBedahPc services={services} number={number('bedah3d')} />,
    process: () => (
      <HomeProcess
        number={number('process')}
        title={copy['home.process.title']}
        steps={blocks.process}
        stats={[
          { value: String(services.length), label: 'layanan jasa' },
          { value: String(paket.length), label: 'paket PC siap pakai' },
          { value: totalProducts.toLocaleString('id-ID'), label: 'produk di Toko' },
          { value: '24 jam', label: 'stress test rakitan' },
        ]}
      />
    ),
    shop: () => (
      <HomeShop
        number={number('shop')}
        produk={catalog.produk}
        shelves={pickShelves()}
        banners={banners}
        totalProducts={totalProducts}
      />
    ),
    faq: () => <HomeFaqMosaic faqs={faq.service} number={number('faq')} />,
    closing: () => (
      <HomeClosing title={copy['home.closing.title']} sub={copy['home.closing.sub']} contact={contact} />
    ),
  };

  return (
    <PageShell>
      <div className="flex min-h-screen flex-col">
        {order.map((id) => (
          <React.Fragment key={id}>{sections[id]()}</React.Fragment>
        ))}
      </div>
    </PageShell>
  );
}
