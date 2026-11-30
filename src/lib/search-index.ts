import type { SearchEntry } from '@/lib/marketplace/types';

/** Layanan jasa dalam pencarian global. */
export interface ServiceSearchEntry {
  slug: string;
  name: string;
}

/** Paket dalam pencarian global: tanpa harga. */
export interface PaketSearchEntry {
  slug: string;
  name: string;
  specs: string;
}

export interface SearchIndex {
  products: SearchEntry[];
  packages: PaketSearchEntry[];
  services: ServiceSearchEntry[];
}

let pending: Promise<SearchIndex> | null = null;

/** Diunduh sekali saat pencarian pertama dibuka; kegagalan tidak disimpan agar bisa dicoba lagi. */
export function loadSearchIndex(): Promise<SearchIndex> {
  pending ??= fetch('/api/search-index')
    .then((response) => {
      if (!response.ok) throw new Error(`indeks pencarian: ${response.status}`);
      return response.json() as Promise<SearchIndex>;
    })
    .catch((error: unknown) => {
      pending = null;
      throw error;
    });
  return pending;
}
