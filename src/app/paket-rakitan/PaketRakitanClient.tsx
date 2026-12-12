'use client';

import React from 'react';
import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { generateCustomBuildWAMessage } from '@/lib/format';
import { useContact } from '@/components/layout/SiteData';
import { CatalogCard } from '@/components/catalog/CatalogCard';
import { SlotImage } from '@/components/ui/SlotImage';
import type { CatalogPaketItem } from '@/lib/catalog/types';
import { NAV_BACK, NAV_FORWARD } from '@/lib/motion';

export interface PaketRakitanClientProps {
  title: string;
  packages: Array<{
    card: Omit<CatalogPaketItem, 'priceIdr'>;
    totalBundlePrice: number;
  }>;
}

/** Kepala pendek dipimpin gambar lebar; teks di atas gambar hanya dengan scrim fungsional. */
export function PaketHeader({ title }: { title: string }) {
  const contact = useContact();
  return (
      <header className="kss-block kss-block-ink relative overflow-hidden">
        <div className="relative aspect-[16/9] md:absolute md:inset-y-0 md:left-[34%] md:right-0 md:aspect-auto">
          <SlotImage slot="home.hero.rakit" sizes="100vw" lcp labelClassName="right-3 top-3" />
          <span
            aria-hidden
            className="absolute inset-0 hidden bg-[linear-gradient(90deg,var(--color-block-ink)_0%,rgb(20_20_20/0.7)_22%,rgb(20_20_20/0)_50%)] md:block"
          />
        </div>
        <div className="kss-container relative flex flex-col justify-end py-5 md:min-h-[14rem] md:py-8">
          <nav aria-label="Breadcrumb" className="text-body-sm text-zinc-300">
            <Link transitionTypes={NAV_BACK} href="/toko" className="underline underline-offset-4 hover:text-white">
              Toko
            </Link>
            <span aria-hidden className="px-2">›</span>
            <span aria-current="page">Paket PC siap pakai</span>
          </nav>
          <h1 className="mt-3 max-w-[16ch] text-h1-page text-balance text-white">{title}</h1>
          <p className="mt-3 max-w-[40ch] text-body text-pretty text-zinc-300">
            Pilih kebutuhan, isi budget, dan lihat PC yang pas. Satu harga total, sudah termasuk perakitan dan instalasi.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link transitionTypes={NAV_FORWARD} href="/konsultasi" className="kss-btn-outline-dark h-11">
              Konsultasi budget
            </Link>
            <a href={generateCustomBuildWAMessage(contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="kss-btn-outline-dark h-11">
              <MessageCircle aria-hidden className="h-4 w-4" />
              Rakit custom via WA
            </a>
          </div>
        </div>
      </header>
  );
}

/** Semua paket KSS tanpa filter: menjaga tautan ke halaman detail dan memberi gambaran harga total. */
export function PaketAllGrid({ packages }: Pick<PaketRakitanClientProps, 'packages'>) {
  return (
    <section aria-labelledby="semua-paket" className="border-t border-line bg-paper">
      <div className="kss-container py-8 lg:py-12">
        <h2 id="semua-paket" className="text-h2 text-ink">Semua paket KSS</h2>
        <p className="mt-1 text-body-sm text-ink-soft">PC siap pakai dengan satu harga total.</p>
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {packages.map(({ card, totalBundlePrice }, index) => (
            <CatalogCard key={card.key} item={{ ...card, priceIdr: totalBundlePrice }} heading="h3" wide highlight={index === 0 && card.featured} />
          ))}
        </div>
      </div>
    </section>
  );
}