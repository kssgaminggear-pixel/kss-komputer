import type { SearchEntry } from '@/lib/marketplace/types';
import { onceJson } from '@/lib/once-json';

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

/** Diunduh saat pencarian pertama dibuka. */
export const loadSearchIndex = onceJson<SearchIndex>('/api/search-index');
