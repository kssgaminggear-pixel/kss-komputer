import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronDown, ChevronRight, ExternalLink, MapPin, MessageCircle, ShieldCheck } from 'lucide-react';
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

        {/* PDP gaya marketplace: foto (5/12), info (4/12), kotak beli lengket (3/12). HP: foto, harga, nama. */}
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
          <div className="min-w-0 max-lg:mx-auto max-lg:w-full max-lg:max-w-[600px] lg:sticky lg:top-32 lg:col-span-5">
            <Morph name={`produk-${product.slug}`}>
              <div>
                <Gallery variant="square" images={[{ src: product.image, alt: product.name }]} />
              </div>
            </Morph>
          </div>

          <div className="flex min-w-0 flex-col lg:col-span-4">
            <h1 className="font-sans text-h1-product text-balance text-ink">{product.name}</h1>
            <div className="mt-1.5">
              <RatingLine rating={product.rating} soldLabel={product.soldLabel} />
            </div>
            <div className="max-lg:order-first max-lg:mb-2 lg:mt-4">
              <Price value={product.priceIdr} className="text-price-xl text-ink" />
              <p className="mt-1.5 flex items-center gap-2">
                <span className={`kss-tag ${soldOut ? 'kss-tag-warn' : 'kss-tag-ok'}`}>{soldOut ? 'Stok habis' : 'Stok tersedia'}</span>
                <span className="text-meta text-zinc-500">Harga normal toko</span>
              </p>
            </div>

            <ul className="mt-5 space-y-2.5 border-y border-line py-4 text-body-sm text-ink" aria-label="Info pembelian">
              <li className="flex items-start gap-2.5">
                <ShieldCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-ink-soft" />
                Garansi distributor sesuai ketentuan produk
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-ink-soft" />
                Toko fisik di Mangga Dua, Jakarta
              </li>
              <li className="flex items-start gap-2.5">
                <MessageCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-ink-soft" />
                Pesan lewat WhatsApp admin atau Tokopedia
              </li>
            </ul>

            <details className="group mt-2 border-b border-line" open>
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between py-3 text-body-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
                Deskripsi produk
                <ChevronDown aria-hidden className="h-4 w-4 transition-transform group-open:rotate-180" />
              </summary>
              <p className="whitespace-pre-line break-words pb-4 text-body-sm text-ink-soft">
                {product.description || 'Spesifikasi dan deskripsi lengkap tersedia di halaman produk Tokopedia.'}
              </p>
            </details>
          </div>

          <aside aria-label="Beli produk" className="min-w-0 lg:sticky lg:top-32 lg:col-span-3">
            <div className="kss-card p-4">
              <p className="text-body-sm font-semibold text-ink">Atur pembelian</p>
              <div className="mt-2 flex items-baseline justify-between gap-2 border-b border-line pb-3">
                <span className="text-meta text-zinc-500">Subtotal</span>
                <Price value={product.priceIdr} className="text-price text-ink" />
              </div>
              <div className="mt-3 flex flex-col gap-2">
                <AddToCartButton primary label="Tambah ke keranjang" disabled={soldOut} className="h-11 w-full" product={cartProduct} />
                {tokopediaButton('h-11 w-full')}
                <a href={waUrl} target="_blank" rel="noopener noreferrer" className="kss-btn-wa h-11 w-full">
                  <MessageCircle aria-hidden className="h-4 w-4" />
                  <span>Tanya via WhatsApp</span>
                </a>
              </div>
              <p className="mt-3 text-meta text-zinc-500">
                Dicek di Tokopedia{' '}
                {new Date(product.checkedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' })}.
                Harga di Tokopedia dapat berbeda karena promo.
              </p>
            </div>
          </aside>
        </div>
        {related.length > 0 && (
          <section className="mt-12">
            <h2 className="mb-4 text-h2 text-ink">Produk lain di etalase ini</h2>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 lg:gap-4 xl:grid-cols-5">
              {related.map((item) => (
                <li key={item.id} className="flex min-w-0 [&>article]:w-full">
                  <ProductCard product={item} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <StickyBuyBar
          summary={<Price value={product.priceIdr} className="text-price-sm text-ink" />}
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
