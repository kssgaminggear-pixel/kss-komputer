'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { MediaImage } from '@/components/ui/MediaImage';
import { Check, ChevronRight, Clock, ExternalLink, MessageCircle, ShieldCheck } from 'lucide-react';
import { generateWhatsAppOrderUrl } from '@/lib/format';
import type { PublicPrebuiltPCDTO } from '@/lib/sanitizer';
import type { PackageSpecCategory } from '@/lib/store-packages';
import { getPackageImage } from '@/lib/package-images';
import { PaymentInfo } from '@/components/payment/PaymentInfo';
import { Price } from '@/components/ui/Price';
import { Morph } from '@/components/ui/Morph';
import { MobileActionBar } from '@/components/ui/MobileActionBar';
import { PaketIsi3d } from '@/components/three/PaketIsi3d';
import { NAV_BACK } from '@/lib/motion';

export default function PaketDetailContent({ pkg }: { pkg: PublicPrebuiltPCDTO }) {
  // Bagian yang sedang disorot pada model 3D.
  const [focusCategory, setFocusCategory] = useState<PackageSpecCategory | null>(null);

  const handleWhatsAppCheckout = () => {
    const url = generateWhatsAppOrderUrl(undefined, {
      buildName: pkg.name,
      items: pkg.specs.map((spec) => ({
        category: spec.category === 'input' || spec.category === 'wireless' ? spec.label : spec.category,
        name: spec.name,
        quantity: 1,
      })),
      totalPrice: pkg.totalBundlePrice,
    });
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const image = getPackageImage(pkg.slug);
  // Unik per paket: Next menyimpan halaman sebelumnya secara tersembunyi di DOM.
  const orderId = `pesan-${pkg.slug}`;

  return (
    <>
      <section className="mx-2 mt-2 rounded-lg bg-block-steel md:mx-3 md:mt-3 md:rounded-xl">
        <div className="kss-container py-6 lg:py-10">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-body-sm text-zinc-600">
            <Link transitionTypes={NAV_BACK} href="/" className="hover:text-ink">Beranda</Link>
            <ChevronRight aria-hidden className="h-3.5 w-3.5" />
            <Link transitionTypes={NAV_BACK} href="/toko" className="hover:text-ink">Toko</Link>
            <ChevronRight aria-hidden className="h-3.5 w-3.5" />
            <Link transitionTypes={NAV_BACK} href="/paket-rakitan" className="hover:text-ink">Paket PC siap pakai</Link>
            <ChevronRight aria-hidden className="h-3.5 w-3.5" />
            <span aria-current="page" className="font-semibold text-ink">{pkg.name}</span>
          </nav>

          <div className="mt-4 grid gap-6 lg:grid-cols-12 lg:items-center">
            {/* Foto tidak diperbesar melebihi ukuran aslinya (240x300) agar tidak buram. */}
            <div data-paket-foto className="flex justify-center rounded-lg border border-ink/10 bg-white/40 py-5 lg:col-span-4 lg:py-8">
              <Morph name={`paket-${pkg.slug}`}>
                <div className="relative aspect-[4/5] w-[min(68%,240px)] overflow-hidden rounded-md">
                  <MediaImage
                    src={image}
                    alt={image ? `Foto unit ${pkg.name}` : `Foto unit ${pkg.name} belum tersedia`}
                    fallbackLabel="Foto belum tersedia"
                    lcp
                    sizes="240px"
                    className="object-cover"
                  />
                </div>
              </Morph>
            </div>
            <div className="lg:col-span-8">
              <div className="flex flex-wrap gap-2">
                {[pkg.platform, 'PC rakitan'].map((value) => (
                  <span key={value} className="kss-tag kss-tag-neutral bg-white">{value}</span>
                ))}
              </div>
              <h1 className="mt-3 text-[clamp(1.875rem,4vw,3rem)] font-extrabold leading-[1.08] tracking-[-0.02em] text-ink">
                {pkg.name}
              </h1>
              <p className="mt-3 max-w-[60ch] text-body text-ink">{pkg.description}</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {pkg.highlights.map((highlight) => (
                  <li key={highlight} className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-body-sm text-ink">
                    <Check aria-hidden className="h-4 w-4 shrink-0" />
                    {highlight}
                  </li>
                ))}
              </ul>
              <div className="mt-4 lg:hidden">
                <span className="kss-label block text-zinc-600">Total harga paket</span>
                <Price value={pkg.totalBundlePrice} className="text-2xl text-ink" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="kss-container grid grid-cols-1 gap-6 py-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:py-12">
        <div className="space-y-8">
          <PaketIsi3d parts={pkg.specs} active={focusCategory} onSelect={setFocusCategory} />

          <section aria-labelledby="spesifikasi-paket" data-spec-list>
            <h2 id="spesifikasi-paket" className="font-display text-2xl font-bold text-ink">Spesifikasi paket</h2>
            <p className="mt-1 text-body-sm text-zinc-600">
              Mengikuti listing Tokopedia. Stok dan pilihan tambahan RAM atau penyimpanan ditanyakan lewat WhatsApp.
            </p>
            <dl className="mt-4 divide-y divide-line rounded-lg border border-line bg-white">
              {pkg.specs.map((spec) => (
                <div key={spec.category} className="grid gap-1 px-4 py-3 sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-4">
                  <dt className="text-body-sm text-zinc-600">{spec.label}</dt>
                  <dd className="text-body-sm font-semibold text-ink">{spec.name}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <aside id={orderId} data-order-card className="scroll-mt-24 space-y-4 rounded-lg border border-line bg-white p-5 lg:sticky lg:top-24">
          <div>
            <span className="kss-label block text-zinc-600">Total harga paket siap pakai</span>
            <Price value={pkg.totalBundlePrice} className="text-3xl text-ink" />
            <p className="mt-1 text-body-sm text-ink">Sudah termasuk perakitan dan instalasi</p>
          </div>

          <div className="space-y-2">
            <button type="button" onClick={handleWhatsAppCheckout} className="kss-btn-dark h-12 w-full text-sm">
              <MessageCircle aria-hidden className="h-4 w-4" />
              Pesan paket ini via WhatsApp
            </button>
            <a href={pkg.tokopediaUrl} target="_blank" rel="noopener noreferrer" className="kss-btn-tokopedia h-12 w-full text-sm">
              Beli di Tokopedia
              <ExternalLink aria-hidden className="h-4 w-4" />
            </a>
            <PaymentInfo />
          </div>

          <ul className="space-y-2 border-t border-line pt-3 text-body-sm text-zinc-600">
            <li className="flex items-start gap-2">
              <ShieldCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
              Garansi distributor sesuai ketentuan tiap komponen
            </li>
            <li className="flex items-start gap-2">
              <Clock aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
              Jadwal selesai dikonfirmasi lewat WhatsApp
            </li>
          </ul>
        </aside>
      </div>

      <MobileActionBar hideNear={orderId}>
        <div className="min-w-0">
          <span className="block text-meta text-zinc-600">Total paket</span>
          <Price value={pkg.totalBundlePrice} className="text-lg text-ink" />
        </div>
        <div className="flex shrink-0 gap-2">
          <button type="button" onClick={handleWhatsAppCheckout} className="kss-btn-dark h-11 px-4">
            <MessageCircle aria-hidden className="h-4 w-4" />
            Pesan
          </button>
          <a href={pkg.tokopediaUrl} target="_blank" rel="noopener noreferrer" className="kss-btn-tokopedia h-11 px-4">
            Tokopedia
          </a>
        </div>
      </MobileActionBar>
    </>
  );
}
