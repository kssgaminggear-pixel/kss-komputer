import { getSearchEntries } from '@/lib/marketplace/server';
import { getPaketItems } from '@/lib/catalog/server';
import { getPublicServices } from '@/lib/server-catalog';
import type { SearchIndex } from '@/lib/search-index';

/** Indeks pencarian global, tanpa harga. Hanya data statis, jadi dirender saat build. */
export function GET() {
  const index: SearchIndex = {
    products: getSearchEntries(),
    packages: getPaketItems().map((item) => ({ slug: item.slug, name: item.name, specs: item.specs.join(' · ') })),
    services: getPublicServices()
      .filter((service) => service.isActive)
      .map((service) => ({ slug: service.slug, name: service.title })),
  };
  return Response.json(index);
}
