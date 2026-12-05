import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { ChapterHeader } from '@/components/ui/ChapterHeader';
import { MediaImage } from '@/components/ui/MediaImage';
import { Morph } from '@/components/ui/Morph';
import { PcbLines } from '@/components/ui/PcbLines';
import { Price } from '@/components/ui/Price';
import type { CatalogPaketItem } from '@/lib/catalog/types';
import { NAV_FORWARD } from '@/lib/motion';

/** Tiga paket: termurah, unggulan, dan tertinggi. Hanya harga total yang tampil. */
export function HomePackages({
  paket,
  total,
  number,
  title,
}: {
  paket: CatalogPaketItem[];
  total: number;
  number: string;
  title: string;
}) {
  return (
    <section aria-labelledby="judul-paket" className="py-6 lg:py-24">
      <div className="kss-container">
        <ChapterHeader
          number={number}
          label="Paket PC"
          id="judul-paket"
          title={title}
          action={
            <Link transitionTypes={NAV_FORWARD} href="/paket-rakitan" className="kss-btn-outline h-11 px-5">
              Semua paket · {total}
              <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
          }
        />
        <ul className="kss-rail mt-6 sm:grid-cols-3 sm:gap-4 lg:mt-10 lg:gap-6">
          {paket.map((item) => (
            <li key={item.key} className="kss-reveal">
              <article className="kss-zoom relative h-full overflow-hidden rounded-md border border-line bg-white hover:shadow-float">
                {item.featured && <span aria-hidden className="kss-ring-selected pointer-events-none absolute inset-0 z-10 rounded-md" />}
                <Link transitionTypes={NAV_FORWARD} href={item.href} className="kss-focusable group flex h-full flex-col">
                  <span className="relative flex aspect-[3/2] items-center justify-center overflow-hidden bg-block-ink sm:aspect-[4/3]">
                    <PcbLines className="inset-0 h-full w-full text-white opacity-[0.16]" />
                    {/* Foto unit asli hanya 240px, jadi tidak dibentangkan memenuhi kartu. */}
                    <span data-zoom className="relative flex h-[90%] max-h-[300px] items-center justify-center">
                      <Morph name={`paket-${item.href.split('/').pop()}`}>
                        <span className="relative block aspect-[4/5] h-full overflow-hidden rounded-sm">
                          <MediaImage src={item.image} alt="" sizes="240px" fallbackLabel="Foto menyusul" />
                        </span>
                      </Morph>
                    </span>
                    {item.featured && <span className="kss-tag kss-tag-accent absolute left-3 top-3">Unggulan</span>}
                  </span>
                  <span className="flex flex-1 flex-col p-4 lg:p-5">
                    <h3 className="font-display text-xl font-bold leading-snug tracking-[-0.02em] text-ink group-hover:underline">
                      {item.name}
                    </h3>
                    <span className="mt-3 flex flex-wrap gap-1.5">
                      {item.specs.slice(0, 3).map((spec) => (
                        <span key={spec} className="kss-spec-pill h-6 px-2.5">
                          {spec}
                        </span>
                      ))}
                    </span>
                    <span className="mt-auto block pt-4">
                      <span className="kss-label block text-zinc-500">{item.priceLabel}</span>
                      <Price value={item.priceIdr} className="text-[1.75rem] text-ink" />
                      <span className="kss-btn-dark mt-3 h-11 w-full">Lihat detail</span>
                    </span>
                  </span>
                </Link>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
