import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight, ExternalLink, MessageCircle } from 'lucide-react';
import { JsonLd } from '@/components/seo/JsonLd';
import { Gallery } from '@/components/ui/Gallery';
import { Morph } from '@/components/ui/Morph';
import { StickyBuyBar } from '@/components/ui/StickyBuyBar';
import { AddToCartButton } from '@/components/toko/AddToCartButton';
import { ProductCard, RatingLine } from '@/components/toko/ProductCard';
import { Price } from '@/components/ui/Price';
import { SITE_URL } from '@/lib/constants';
import { getContent } from '@/lib/content/get';
import { fillWa } from '@/lib/content/wa';
import {
  getMarketplaceEtalase,
  getMarketplaceProductBySlug,
  getMarketplaceProducts,
  getRelatedProducts,
} from '@/lib/marketplace/server';
import { PageShell } from '@/components/ui/PageShell';
import { NAV_BACK } from '@/lib/motion';

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getMarketplaceProducts().map((product) => ({ slug: product.slug }));
}

export const instant = false;

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = getMarketplaceProductBySlug(slug);
  if (!product) return { title: 'Produk tidak ditemukan', robots: { index: false } };
  const title = `${product.name} — Toko KSS Komputer`;
  const description = `${product.name}. ${product.soldLabel} terjual di toko Tokopedia KSS Komputer.`;
  const images = product.image ? [{ url: product.image, alt: product.name }] : undefined;
  return {
    title,
    description,
    alternates: { canonical: `/toko/${product.slug}` },
    openGraph: { title, description, url: `/toko/${product.slug}`, type: 'website', images },
    twitter: { card: 'summary_large_image', title, description, images: images?.map((image) => image.url) },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = getMarketplaceProductBySlug(slug);
  if (!product) notFound();

  const shelf = getMarketplaceEtalase().find((item) => product.etalaseIds.includes(item.id));
  const related = getRelatedProducts(product);
  const soldOut = product.stock === 'out_of_stock';
  const [{ whatsapp }, wa] = await Promise.all([getContent('site.contact'), getContent('site.wa')]);
  const waUrl = `https://wa.me/${whatsapp}?text=${encodeURIComponent(
    fillWa(wa.productAsk, { produk: product.name, tautan: `${SITE_URL}/toko/${product.slug}` })
  )}`;

  const cartProduct = {
    id: product.id,
    slug: product.slug,
    name: product.name,
    unitPrice: product.priceIdr,
    tokopediaUrl: product.tokopediaUrl,
    image: product.image,
  };

  const tokopediaButton = (className: string) => (
    <a
      href={product.tokopediaUrl}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className={`kss-btn-tokopedia ${className}`}
    >
      <span>{soldOut ? 'Lihat di Tokopedia' : 'Beli di Tokopedia'}</span>
      <ExternalLink aria-hidden className="h-4 w-4" />
    </a>
  );

  return (
    <PageShell>
      <div className="kss-container py-6 sm:py-8">
        <JsonLd
          data={[
            {
              '@context': 'https://schema.org',
              '@type': 'Product',
              name: product.name,
              image: product.image ? `${SITE_URL}${product.image}` : undefined,
              offers: {
                '@type': 'Offer',
                price: product.priceIdr,
                priceCurrency: 'IDR',
                availability: soldOut ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
                url: product.tokopediaUrl,
              },
            },
          ]}
        />

        <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-meta text-zinc-500">
          <Link transitionTypes={NAV_BACK} href="/toko" className="hover:text-zinc-900">Toko</Link>
          {shelf && (
            <>
              <ChevronRight aria-hidden className="h-3.5 w-3.5" />
              <Link transitionTypes={NAV_BACK} href={`/toko/etalase/${shelf.slug}`} className="hover:text-zinc-900">{shelf.name}</Link>
            </>
          )}
          <ChevronRight aria-hidden className="h-3.5 w-3.5" />
          <span aria-current="page" className="line-clamp-1 text-zinc-900">{product.name}</span>
        </nav>

        {/* Galeri 1:1 di kiri, panel harga eceran lengket di kanan. */}
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start lg:gap-10">
          <div className="min-w-0 max-lg:mx-auto max-lg:w-full max-lg:max-w-[600px]">
            <Morph name={`produk-${product.slug}`}>
              <div>
                <Gallery variant="square" images={[{ src: product.image, alt: product.name }]} />
              </div>
            </Morph>
          </div>

          <div className="min-w-0 lg:sticky lg:top-24">
            <h1 className="font-display text-2xl font-bold leading-tight tracking-[-0.02em] text-balance text-ink sm:text-3xl">
              {product.name}
            </h1>
            <div className="mt-2">
              <RatingLine rating={product.rating} soldLabel={product.soldLabel} />
            </div>

            <div className="kss-card-float mt-4 border border-line p-5">
              <span className="kss-label block text-zinc-600">Harga normal toko</span>
              <Price value={product.priceIdr} className="text-[clamp(2.25rem,4vw,3.25rem)] leading-tight text-ink" />
              <p className="mt-1">
                <span className={`kss-tag ${soldOut ? 'kss-tag-warn' : 'kss-tag-ok'}`}>
                  {soldOut ? 'Stok habis' : 'Stok tersedia'}
                </span>
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <AddToCartButton primary label="Tambah ke keranjang" disabled={soldOut} className="h-12 w-full" product={cartProduct} />
                <div className="grid gap-2 sm:grid-cols-2">
                  {tokopediaButton('h-12')}
                  <a href={waUrl} target="_blank" rel="noopener noreferrer" className="kss-btn-wa h-12">
                    <MessageCircle aria-hidden className="h-4 w-4" />
                    <span>Tanya via WhatsApp</span>
                  </a>
                </div>
              </div>
              <p className="mt-3 text-meta text-zinc-500">
                Dicek di Tokopedia{' '}
                {new Date(product.checkedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' })}.
                Harga di Tokopedia dapat berbeda karena promo.
              </p>
            </div>

            <details className="group mt-4 rounded-lg border border-line bg-white px-4">
              <summary className="min-h-12 cursor-pointer py-3 text-body-sm font-semibold text-ink">Deskripsi produk</summary>
              <p className="whitespace-pre-line break-words pb-4 text-body text-ink-soft">
                {product.description || 'Spesifikasi dan deskripsi lengkap tersedia di halaman produk Tokopedia.'}
              </p>
            </details>
          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-12">
            <h2 className="mb-4 text-h2 text-ink">Produk lain di etalase ini</h2>
            <ul className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
              {related.map((item) => (
                <li key={item.id} className="flex min-w-0 [&>article]:w-full">
                  <ProductCard product={item} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <StickyBuyBar
          summary={<Price value={product.priceIdr} className="text-base text-ink" />}
          action={
            <>
              <AddToCartButton iconOnly disabled={soldOut} product={cartProduct} />
              {tokopediaButton('h-11 px-4')}
            </>
          }
        />
      </div>
    </PageShell>
  );
}
