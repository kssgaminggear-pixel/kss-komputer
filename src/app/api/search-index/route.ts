import { getSearchEntries } from '@/lib/marketplace/server';
import { getPaketItems } from '@/lib/catalog/server';
import { listServices } from '@/lib/catalog/live';
import type { SearchIndex } from '@/lib/search-index';

/** Indeks pencarian global, tanpa harga. Dirender saat build; berubah bila admin mengubah jasa atau paket. */
export async function GET() {
  const [paket, services] = await Promise.all([getPaketItems(), listServices()]);
  const index: SearchIndex = {
    products: getSearchEntries(),
    packages: paket.map((item) => ({ slug: item.slug, name: item.name, specs: item.specs.join(' · ') })),
    services: services.map((service) => ({ slug: service.slug, name: service.title })),
  };
  return Response.json(index);
}
