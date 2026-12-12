import React from 'react';
import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { CatalogCard } from '@/components/catalog/CatalogCard';
import { ScrollToResults } from '@/components/paket/ScrollToResults';
import type { Candidate, Recommendation } from '@/lib/catalog/recommend';
import type { CatalogPaketItem, CatalogProdukItem } from '@/lib/catalog/types';
import { formatBudgetShort, USE_CASE_LABEL, type UseCase } from '@/lib/catalog/use-case';
import { NAV_FORWARD } from '@/lib/motion';

type Entry = Candidate<CatalogPaketItem | CatalogProdukItem>;

function Group({ title, note, entries, wide = true }: { title: string; note?: string; entries: Entry[]; wide?: boolean }) {
  if (entries.length === 0) return null;
  return (
    <section className="mt-8 first:mt-0" aria-label={title}>
      <h3 className="text-title text-ink">{title}</h3>
      {note && <p className="mt-1 text-body-sm text-ink-soft">{note}</p>}
      <ul className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
        {entries.map((entry) => (
          <li key={entry.item.key} className="relative">
            {entry.aiStarter && <span className="kss-tag kss-tag-accent absolute right-2 top-2 z-10">AI pemula</span>}
            <CatalogCard item={entry.item} heading="h4" wide={wide} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Langkah 3: hasil rekomendasi, dirender server dari parameter URL. */
export function PaketFinderResults({
  jenis,
  budget,
  result,
  whatsappUrl,
  tokoHref,
}: {
  jenis: UseCase;
  budget: number;
  result: Recommendation<CatalogPaketItem | CatalogProdukItem>;
  whatsappUrl: string;
  tokoHref: string;
}) {
  const label = USE_CASE_LABEL(jenis);
  const budgetText = formatBudgetShort(budget);
  return (
    <section id="hasil" aria-labelledby="hasil-judul" className="scroll-mt-28 border-t border-line pt-8">
      <ScrollToResults targetId="hasil-judul" />
      <h2 id="hasil-judul" tabIndex={-1} className="text-h2 text-ink outline-none">
        <span className="kss-num mr-2 text-zinc-500">3</span>
        {result.empty ? `Belum ada ${label} di bawah ${budgetText}` : `Rekomendasi ${label} untuk budget ${budgetText}`}
      </h2>
      <p className="mt-2 text-body-sm text-ink-soft" aria-live="polite">
        {result.empty
          ? 'Ini pilihan terdekat. Teknisi KSS juga bisa merakit sesuai budget Anda.'
          : 'Harga total sesuai listing Tokopedia KSS, sudah termasuk perakitan dan instalasi.'}
      </p>

      <div className="mt-6">
        {result.best && <Group title="Paling pas" entries={[result.best]} />}
        <Group title="Pilihan lain di bawah budget" entries={result.under} />
        <Group title="Sedikit di atas budget" entries={result.over} />
        <Group title="Terdekat dengan budget Anda" entries={result.nearest} />
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="kss-btn-dark h-11">
          <MessageCircle aria-hidden className="h-4 w-4" />
          Konsultasi via WhatsApp
        </a>
        <Link transitionTypes={NAV_FORWARD} href={tokoHref} className="kss-btn-outline h-11">
          Lihat semua {label} di Toko
        </Link>
        <a href="#jenis" className="text-body-sm font-semibold text-ink underline underline-offset-4">
          Ganti jenis atau budget
        </a>
      </div>
    </section>
  );
}
