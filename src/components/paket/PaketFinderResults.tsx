import React from 'react';
import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { CatalogCard } from '@/components/catalog/CatalogCard';
import { ResultTabs, type ResultPanel } from '@/components/paket/ResultTabs';
import { ScrollToResults } from '@/components/paket/ScrollToResults';
import type { Candidate, Recommendation } from '@/lib/catalog/recommend';
import type { CatalogPaketItem, CatalogProdukItem } from '@/lib/catalog/types';
import { balance, gridClass, isCompact } from '@/lib/catalog/result-layout';
import { formatBudgetShort, USE_CASE_LABEL, type UseCase } from '@/lib/catalog/use-case';
import { NAV_FORWARD } from '@/lib/motion';

type Entry = Candidate<CatalogPaketItem | CatalogProdukItem>;

function Cards({ entries }: { entries: Entry[] }) {
  const n = balance(entries.length);
  const shown = entries.slice(0, n);
  const compact = isCompact(n);
  return (
    <ul className={gridClass(n)}>
      {shown.map((entry) => (
        <li key={entry.item.key} className="relative flex">
          {entry.aiStarter && <span className="kss-tag kss-tag-accent absolute right-2 top-2 z-10">AI pemula</span>}
          <div className="flex w-full flex-col">
            <CatalogCard item={entry.item} heading="h4" wide={!compact} featured={n === 1} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function buildPanels(result: Recommendation<CatalogPaketItem | CatalogProdukItem>): ResultPanel[] {
  const panels: ResultPanel[] = [];
  if (result.best) {
    panels.push({
      id: 'pas',
      label: 'Paling pas',
      title: 'Paling pas untuk budget Anda',
      content: (
        <>
          <Cards entries={[result.best]} />
          {result.alternatives.length === 2 && (
            <div className="mt-6">
              <h4 className="mb-3 text-body-sm font-semibold text-ink-soft">Alternatif dekat</h4>
              <Cards entries={result.alternatives} />
            </div>
          )}
        </>
      ),
    });
  }
  if (result.under.length > 0) {
    const count = balance(result.under.length);
    panels.push({ id: 'bawah', label: 'Di bawah budget', count, title: 'Pilihan di bawah budget', content: <Cards entries={result.under} /> });
  }
  if (result.over.length > 0) {
    const count = balance(result.over.length);
    panels.push({ id: 'atas', label: 'Di atas budget', count, title: 'Sedikit di atas budget', content: <Cards entries={result.over} /> });
  }
  if (result.nearest.length > 0) {
    panels.push({ id: 'terdekat', label: 'Terdekat', title: 'Terdekat dengan budget Anda', content: <Cards entries={result.nearest} /> });
  }
  return panels;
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
          ? 'Ini pilihan terdekat. Tanyakan teknisi KSS lewat WhatsApp bila belum pas.'
          : 'Harga total sesuai listing Tokopedia KSS, sudah termasuk perakitan dan instalasi.'}
      </p>

      <div className="mt-6">
        <ResultTabs key={`-`} panels={buildPanels(result)} />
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
