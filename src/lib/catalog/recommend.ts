/**
 * Memilih rekomendasi PC untuk satu jenis dan budget. Murni, tanpa akses data.
 * Paket KSS diutamakan atas listing Toko bila harganya mendekati budget.
 */
import type { UseCase } from './use-case';

export interface Candidate<T> {
  item: T;
  priceIdr: number;
  source: 'paket' | 'toko';
  useCases: readonly UseCase[];
  aiStarter?: boolean;
}

export interface Recommendation<T> {
  /** Paling pas: harga tertinggi di bawah budget; paket KSS menang bila ≥75% budget. */
  best: Candidate<T> | null;
  /** Pilihan lain di bawah budget, harga menurun. */
  under: Candidate<T>[];
  /** Dua pendamping paling pas (dari bawah budget, dilengkapi dari atas budget); kosong bila kurang dari dua. */
  alternatives: Candidate<T>[];
  /** Sedikit di atas budget (maks 115%), harga naik. */
  over: Candidate<T>[];
  /** Bila tidak ada yang di bawah budget: yang termurah dari jenis itu. */
  nearest: Candidate<T>[];
  empty: boolean;
}

export const OVER_BUDGET_RATIO = 1.15;
const MAX_UNDER = 6;
const MAX_OVER = 3;
const MAX_NEAREST = 3;

export function recommend<T>(pool: readonly Candidate<T>[], jenis: UseCase, budget: number): Recommendation<T> {
  const kind = pool.filter((entry) => entry.useCases.includes(jenis));
  const under = kind.filter((entry) => entry.priceIdr <= budget).sort((a, b) => b.priceIdr - a.priceIdr);
  const over = kind
    .filter((entry) => entry.priceIdr > budget && entry.priceIdr <= budget * OVER_BUDGET_RATIO)
    .sort((a, b) => a.priceIdr - b.priceIdr)
    .slice(0, MAX_OVER);

  if (under.length === 0) {
    const nearest = kind.filter((entry) => entry.priceIdr > budget).sort((a, b) => a.priceIdr - b.priceIdr).slice(0, MAX_NEAREST);
    return { best: null, alternatives: [], under: [], over: [], nearest, empty: true };
  }

  const paketNearBudget = under.find((entry) => entry.source === 'paket' && entry.priceIdr >= budget * 0.75);
  const best = paketNearBudget ?? under[0];
  const rest = under.filter((entry) => entry !== best);
  const pair = [...rest.slice(0, 2), ...over].slice(0, 2);
  return {
    best,
    alternatives: pair.length === 2 ? pair : [],
    under: rest.slice(0, MAX_UNDER),
    over,
    nearest: [],
    empty: false,
  };
}

/** Jumlah pilihan per jenis, untuk label kartu jenis. */
export function countByUseCase<T>(pool: readonly Candidate<T>[]): Record<UseCase, number> {
  const counts: Record<UseCase, number> = { office: 0, gaming: 0, desain: 0, ai: 0 };
  for (const entry of pool) for (const kind of entry.useCases) counts[kind] += 1;
  return counts;
}
