import React, { Suspense } from 'react';
import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Geist_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { BottomNav } from '@/components/layout/BottomNav';
import { RetailCartDrawer } from '@/components/cart/RetailCartDrawer';
import { JsonLd } from '@/components/seo/JsonLd';
import { ServiceWorkerRegister } from '@/components/layout/ServiceWorkerRegister';
import { getMarketplaceEtalase } from '@/lib/marketplace/server';
import { listServices } from '@/lib/catalog/live';
import { getContent } from '@/lib/content/get';
import { SiteDataProvider } from '@/components/layout/SiteData';
import { SITE_URL } from '@/lib/constants';
import { SEO_DEFAULTS } from '@/lib/seo-defaults';
import { organizationSchema, websiteSchema } from '@/lib/seo';
import { MotionPolicy } from '@/components/layout/MotionPolicy';
import { AnnouncementBar } from '@/components/layout/AnnouncementBar';
import { PreviewBar } from '@/components/layout/PreviewBar';
import { AccountSlot } from '@/app/akun/_components/AccountSlot';
import { accountsEnabled } from '@/lib/auth/accounts-enabled';

// Huruf isi, UI, dan harga (angka tabular). Variabel 200–800.
const jakarta = Plus_Jakarta_Sans({
  variable: '--font-jakarta',
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
});

// Hanya untuk kode pesanan/servis/invoice.
const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

// Huruf judul (h1/h2). Variabel, jadi cukup satu berkas.
const bricolage = Bricolage_Grotesque({
  variable: '--font-bricolage',
  subsets: ['latin'],
  axes: ['opsz'],
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#141414',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

const BASE_METADATA: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SEO_DEFAULTS.home.title,
  description: SEO_DEFAULTS.home.description,
  manifest: '/manifest.json',
  alternates: {
    canonical: '/',
  },
  icons: {
    icon: '/icons/kss-192.png',
    apple: '/icons/kss-apple.png',
  },
  keywords: [
    'rakit pc jakarta',
    'kss komputer',
    'rakit pc custom whatsapp',
    'pc gaming mangga dua',
    'konsultasi rakit pc whatsapp',
    'servis komputer mangga dua',
    'pc workstation ryzen 7000',
  ],
  openGraph: {
    title: 'KSS Komputer — Servis, Rakit & Upgrade PC di Jakarta',
    description:
      'Paket PC siap pakai dengan satu harga total, pilihan upgrade, dan layanan jasa komputer.',
    images: [
      {
        url: '/images/tokopedia/banner-pc-store.webp',
        width: 700,
        height: 600,
        alt: 'Etalase PC dan gaming gear KSS Komputer',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'KSS Komputer — Servis, Rakit & Upgrade PC di Jakarta',
    description:
      'Paket PC siap pakai, upgrade terukur, dan jasa servis di Mangga Dua, Jakarta.',
    images: ['/images/tokopedia/banner-pc-store.webp'],
  },
};

/** Beranda sekaligus bawaan situs: isian "Beranda" di editor SEO menimpa judul, deskripsi, dan gambar OG. */
export async function generateMetadata(): Promise<Metadata> {
  const override = (await getContent('site.seo')).home;
  if (!override) return BASE_METADATA;
  const { title, description, ogImage } = override;
  const share = {
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
  };
  return {
    ...BASE_METADATA,
    ...share,
    openGraph: {
      ...BASE_METADATA.openGraph,
      ...share,
      ...(ogImage ? { images: [{ url: ogImage, alt: title || SEO_DEFAULTS.home.title }] } : {}),
    },
    twitter: { ...BASE_METADATA.twitter, ...share, ...(ogImage ? { images: [ogImage] } : {}) },
  };
}
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [services, contact, wa, labels, slots] = await Promise.all([
    listServices(),
    getContent('site.contact'),
    getContent('site.wa'),
    getContent('site.labels'),
    getContent('site.slots'),
  ]);
  const serviceEntries = services.map((service) => ({ slug: service.slug, name: service.title }));
  const serviceImages = Object.fromEntries(
    services.flatMap((service) => (service.image ? [[service.slug, service.image]] : []))
  );
  const serviceLinks = [
    ...serviceEntries.map((service) => ({ href: `/jasa/${service.slug}`, label: service.name })),
    { href: '/jasa', label: 'Semua layanan' },
    { href: '/konsultasi', label: 'Konsultasi' },
  ];
  const showAccount = accountsEnabled();
  const shopLinks = [
    { href: '/paket-rakitan', label: 'Paket PC siap pakai' },
    ...[...getMarketplaceEtalase()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 6)
      .map((shelf) => ({ href: `/toko/etalase/${shelf.slug}`, label: shelf.name })),
    { href: '/toko', label: 'Semua produk' },
  ];

  return (
    <html
      lang="id"
      className={`${jakarta.variable} ${geistMono.variable} ${bricolage.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-paper font-sans text-zinc-900 pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <SiteDataProvider contact={contact} serviceImages={serviceImages} wa={wa} labels={labels} slots={slots}>
        <a
          href="#konten"
          className="sr-only rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60]"
        >
          Lewati ke konten
        </a>
        <JsonLd data={[organizationSchema(contact), websiteSchema()]} />
        <Suspense fallback={null}>
          <PreviewBar />
        </Suspense>
        <div data-site-chrome className="contents">
          <AnnouncementBar />
        </div>
        {/* Tinggi sama dengan navbar asli (tes: tests/visual/navbar-tinggi.spec.ts) agar konten tidak terdorong saat navbar tiba. */}
        <div data-site-chrome className="contents">
          <Suspense fallback={<div aria-hidden className="h-[57px] sm:h-[89px] lg:h-[138px]" />}>
            <Navbar
              serviceLinks={serviceLinks}
              shopLinks={shopLinks}
              accountSlot={
                showAccount ? (
                  <Suspense fallback={<span aria-hidden className="hidden h-9 w-9 md:block" />}>
                    <AccountSlot />
                  </Suspense>
                ) : null
              }
            />
          </Suspense>
        </div>
        <main id="konten" tabIndex={-1} className="flex-1 w-full focus:outline-none">{children}</main>
        <div data-site-chrome className="contents">
          <Footer />
          <Suspense fallback={null}>
            <BottomNav showAccount={showAccount} />
          </Suspense>
        </div>
        <RetailCartDrawer checkout={showAccount} />
        <ServiceWorkerRegister />
        <MotionPolicy />
        </SiteDataProvider>
      </body>
    </html>
  );
}
