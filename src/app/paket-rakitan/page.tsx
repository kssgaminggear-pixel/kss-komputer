import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageShell } from '@/components/ui/PageShell';
import { PaketFinderForm } from '@/components/paket/PaketFinderForm';
import { PaketFinderResults } from '@/components/paket/PaketFinderResults';
import { countByUseCase, recommend } from '@/lib/catalog/recommend';
import { getPcCandidates, toPaketItem } from '@/lib/catalog/server';
import { listPackages } from '@/lib/catalog/live';
import {
  BUDGET_MAX,
  BUDGET_MIN,
  formatBudgetShort,
  isUseCase,
  parseBudget,
  USE_CASE_LABEL,
  USE_CASE_META,
} from '@/lib/catalog/use-case';
import { getContent } from '@/lib/content/get';
import { pageMetadata } from '@/lib/content/seo-meta';
import { generateCustomBuildWAMessage } from '@/lib/format';
import { PaketAllGrid, PaketHeader } from './PaketRakitanClient';

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata('paket-rakitan', { alternates: { canonical: '/paket-rakitan' } });
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** Bagian yang membaca parameter URL: form terisi dan hasil rekomendasi. Dirender server. */
async function Finder({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const rawJenis = first(params.jenis);
  const jenis = isUseCase(rawJenis) ? rawJenis : null;
  const rawBudget = (first(params.budget) ?? '').slice(0, 20);
  const budget = parseBudget(rawBudget);

  const [candidates, contact] = await Promise.all([getPcCandidates(), getContent('site.contact')]);
  const counts = countByUseCase(candidates);
  const budgetError =
    jenis && rawBudget && budget === null
      ? `Isi budget antara ${formatBudgetShort(BUDGET_MIN)} dan ${formatBudgetShort(BUDGET_MAX)}.`
      : undefined;

  return (
    <>
      <PaketFinderForm counts={counts} initialJenis={jenis} initialBudget={rawBudget} serverError={budgetError} />
      {jenis && budget !== null && (
        <div className="mt-10">
          <PaketFinderResults
            jenis={jenis}
            budget={budget}
            result={recommend(candidates, jenis, budget)}
            whatsappUrl={generateCustomBuildWAMessage(contact.whatsapp, {
              subject: `${USE_CASE_LABEL(jenis)}, budget ${formatBudgetShort(budget)}`,
            })}
            tokoHref={`/toko/etalase/${USE_CASE_META[jenis].etalaseSlug}`}
          />
        </div>
      )}
    </>
  );
}

/** Cadangan saat parameter dibaca: form kosong yang sama, jadi tampilan tidak melompat. */
async function FinderFallback() {
  const counts = countByUseCase(await getPcCandidates());
  return <PaketFinderForm counts={counts} />;
}

export default async function PaketRakitanPage({ searchParams }: { searchParams: SearchParams }) {
  // Daftar hanya butuh data kartu; rincian komponen tidak dikirim ke browser.
  // Total paket dikirim sebagai totalBundlePrice; nama field harga eceran khusus data Toko.
  const [list, copy] = await Promise.all([listPackages(), getContent('site.copy')]);
  const packages = list.map((pkg) => {
    const { priceIdr, ...card } = toPaketItem(pkg);
    return { card, totalBundlePrice: priceIdr };
  });
  return (
    <PageShell>
      <PaketHeader title={copy['paket.title']} />
      <div id="jenis" className="kss-container scroll-mt-28 py-8 lg:py-12">
        <Suspense fallback={<FinderFallback />}>
          <Finder searchParams={searchParams} />
        </Suspense>
      </div>
      <PaketAllGrid packages={packages} />
    </PageShell>
  );
}
