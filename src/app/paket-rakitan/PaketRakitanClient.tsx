'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { RotateCcw, MessageCircle } from 'lucide-react';
import { generateCustomBuildWAMessage } from '@/lib/format';
import { useContact } from '@/components/layout/SiteData';
import { CatalogCard } from '@/components/catalog/CatalogCard';
import { SlotImage } from '@/components/ui/SlotImage';
import type { CatalogPaketItem } from '@/lib/catalog/types';
import { NAV_BACK, NAV_FORWARD } from '@/lib/motion';

type BudgetFilter = 'all' | 'under-7m' | '7-12m' | '12-20m' | 'above-20m';
type SortOption = 'featured' | 'price-asc' | 'price-desc';

const BUDGETS: Array<{ value: BudgetFilter; label: string }> = [
  { value: 'all', label: 'Semua budget' },
  { value: 'under-7m', label: '< Rp 7 juta' },
  { value: '7-12m', label: 'Rp 7 - 12 juta' },
  { value: '12-20m', label: 'Rp 12 - 20 juta' },
  { value: 'above-20m', label: '> Rp 20 juta' },
];

const CHIP =
  'inline-flex h-11 shrink-0 items-center whitespace-nowrap rounded-full border px-4 text-[13px] font-semibold transition-colors';

export interface PaketRakitanClientProps {
  title: string;
  packages: Array<{
    card: Omit<CatalogPaketItem, 'priceIdr'>;
    totalBundlePrice: number;
  }>;
}

export default function PaketRakitanPage({ packages, title }: PaketRakitanClientProps) {
  const contact = useContact();
  const [selectedBudget, setSelectedBudget] = useState<BudgetFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const filteredPackages = useMemo(() => {
    return packages.filter((pkg) => {
      // Filter budget
      const totalPrice = pkg.totalBundlePrice;
      if (selectedBudget === 'under-7m' && totalPrice >= 7000000) return false;
      if (selectedBudget === '7-12m' && (totalPrice < 7000000 || totalPrice > 12000000)) return false;
      if (selectedBudget === '12-20m' && (totalPrice < 12000000 || totalPrice > 20000000)) return false;
      if (selectedBudget === 'above-20m' && totalPrice <= 20000000) return false;

      return true;
    }).sort((a, b) => {
      const priceA = a.totalBundlePrice;
      const priceB = b.totalBundlePrice;

      if (sortBy === 'price-asc') return priceA - priceB;
      if (sortBy === 'price-desc') return priceB - priceA;
      // Default: featured first
      return Number(b.card.featured) - Number(a.card.featured);
    });
  }, [selectedBudget, sortBy, packages]);

  const handleResetFilters = () => {
    setSelectedBudget('all');
    setSortBy('featured');
  };

  const hasActiveFilter = selectedBudget !== 'all' || sortBy !== 'featured';

  return (
    <div>
      {/* Kepala pendek dipimpin gambar lebar; teks di atas gambar hanya dengan scrim fungsional. */}
      <header className="kss-block kss-block-ink relative overflow-hidden">
        <div className="relative aspect-[16/9] md:absolute md:inset-y-0 md:left-[34%] md:right-0 md:aspect-auto">
          <SlotImage slot="home.hero.rakit" sizes="100vw" lcp labelClassName="right-3 top-3" />
          <span
            aria-hidden
            className="absolute inset-0 hidden bg-[linear-gradient(90deg,var(--color-block-ink)_0%,rgb(20_20_20/0.7)_22%,rgb(20_20_20/0)_50%)] md:block"
          />
        </div>
        <div className="kss-container relative flex flex-col justify-end py-5 md:min-h-[27rem] md:py-10">
          <nav aria-label="Breadcrumb" className="text-body-sm text-zinc-300">
            <Link transitionTypes={NAV_BACK} href="/toko" className="underline underline-offset-4 hover:text-white">
              Toko
            </Link>
            <span aria-hidden className="px-2">›</span>
            <span aria-current="page">Paket PC siap pakai</span>
          </nav>
          <h1 className="mt-3 max-w-[12ch] text-chapter text-balance text-white">{title}</h1>
          <p className="mt-3 max-w-[40ch] text-body text-pretty text-zinc-300">
            Satu harga total, sesuai listing Tokopedia KSS. Termasuk perakitan dan instalasi.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link transitionTypes={NAV_FORWARD} href="/konsultasi" className="kss-btn-primary h-11">
              Konsultasi budget
            </Link>
            <a href={generateCustomBuildWAMessage(contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="kss-btn-outline-dark h-11">
              <MessageCircle aria-hidden className="h-4 w-4" />
              Rakit custom via WA
            </a>
          </div>
        </div>
      </header>

      <div className="border-b border-line bg-paper lg:sticky lg:top-[57px] lg:z-30">
        <div className="kss-container flex flex-col gap-2 py-3 lg:flex-row lg:items-center lg:gap-4">
          <ul
            aria-label="Budget"
            className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
          >
            {BUDGETS.map((budget) => {
              const active = budget.value === selectedBudget;
              return (
                <li key={budget.value}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedBudget(budget.value)}
                    className={`${CHIP} ${active ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:border-ink'}`}
                  >
                    {budget.label}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="lg:ml-auto lg:w-auto">
            <label htmlFor="f-sort" className="sr-only">
              Urutkan
            </label>
            <select
              id="f-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="kss-input h-11 w-full rounded-full lg:w-44"
            >
              <option value="featured">Rekomendasi</option>
              <option value="price-asc">Harga terendah</option>
              <option value="price-desc">Harga tertinggi</option>
            </select>
          </div>
        </div>
      </div>

      <div className="kss-container py-6 lg:py-10">
        <h2 className="sr-only">Daftar paket</h2>
        <div className="mb-6 flex items-center justify-between gap-3">
          <p className="text-body-sm text-zinc-600" aria-live="polite">
            <span className="kss-num font-semibold text-zinc-950">{filteredPackages.length}</span>{' '}
            paket ditemukan
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 text-meta font-medium text-zinc-600 transition-colors hover:text-zinc-950"
            >
              <RotateCcw aria-hidden className="h-3.5 w-3.5" />
              Reset filter
            </button>
          )}
        </div>

        {filteredPackages.length === 0 ? (
          <div className="rounded-lg border border-dashed border-zinc-300 bg-white p-8 text-center sm:p-12">
            <p className="text-[15px] font-semibold text-zinc-900">
              Tidak ditemukan paket PC yang cocok dengan filter.
            </p>
            <p className="mt-1 text-body-sm text-zinc-600">
              Coba perluas budget atau konsultasikan spesifikasi custom Anda.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button type="button" onClick={handleResetFilters} className="kss-btn-dark">
                Reset filter
              </button>
              <Link transitionTypes={NAV_FORWARD} href="/konsultasi" className="kss-btn-outline">
                Konsultasi custom
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {filteredPackages.map(({ card, totalBundlePrice }, index) => (
              <CatalogCard
                key={card.key}
                item={{ ...card, priceIdr: totalBundlePrice }}
                heading="h3"
                wide
                highlight={index === 0 && card.featured}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
