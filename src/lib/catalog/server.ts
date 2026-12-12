/**
 * HANYA boleh diimpor dari Server Component. Satu-satunya modul yang membaca kedua
 * domain (paket dan produk Toko). Setiap field dipilih satu per satu, tanpa spread,
 * agar rincian komponen paket tidak pernah ikut terkirim.
 */
import { listPackages } from '@/lib/catalog/live';
import { isQuoteListing } from '@/lib/marketplace/display';
import { getMarketplaceProducts, getTopSellers } from '@/lib/marketplace/server';
import { STORE_PACKAGES } from '@/lib/store-packages';
import type { Candidate } from './recommend';
import { analyzeUseCases, PC_ETALASE_IDS } from './use-case';
import { getPackageImage } from '@/lib/package-images';
import type { PublicPrebuiltPCDTO } from '@/lib/sanitizer';
import { toProdukItem } from './produk';
import unitPhotos from './unit-photos.json';
import type { CatalogPaketItem, CatalogProdukItem } from './types';

export { toProdukItem };

const UNIT_PHOTOS = new Set<string>(unitPhotos);

/** Hasil rekomendasi memakai potongan foto unit (bukan spanduk templat) bila tersedia. */
function withUnitPhoto(item: CatalogProdukItem): CatalogProdukItem {
  return UNIT_PHOTOS.has(item.productId) ? { ...item, image: `/images/unit/${item.productId}.webp` } : item;
}

export function toPaketItem(pkg: PublicPrebuiltPCDTO): CatalogPaketItem {
  return {
    kind: 'paket',
    key: `paket:${pkg.id}`,
    slug: pkg.slug,
    href: `/paket-rakitan/${pkg.slug}`,
    name: pkg.name,
    image: pkg.gallery?.[0] ?? getPackageImage(pkg.slug),
    priceIdr: pkg.totalBundlePrice,
    tokopediaUrl: pkg.tokopediaUrl,
    priceLabel: 'Total paket',
    specs: pkg.highlights,
    featured: Boolean(pkg.featured),
  };
}

/** Semua paket, unggulan di depan. */
export async function getPaketItems(): Promise<CatalogPaketItem[]> {
  return (await listPackages())
    .map(toPaketItem)
    .sort((a, b) => Number(b.featured) - Number(a.featured));
}

/**
 * Calon rekomendasi pemandu jenis PC: paket KSS (jenis dari data admin) dan PC siap pakai dari
 * etalase PC Toko. Listing yang sama dengan paket dibuang agar tidak dobel; paket menang.
 */
export async function getPcCandidates(): Promise<Candidate<CatalogPaketItem | CatalogProdukItem>[]> {
  const packages = await listPackages();
  const fromPaket = packages.map<Candidate<CatalogPaketItem | CatalogProdukItem>>((pkg) => ({
    item: toPaketItem(pkg),
    priceIdr: pkg.totalBundlePrice,
    source: 'paket',
    useCases: pkg.useCases,
    aiStarter: pkg.aiStarter,
  }));
  const packageListings = new Set(STORE_PACKAGES.map((pkg) => pkg.listingId));
  const pcShelves = new Set<string>(PC_ETALASE_IDS);
  const fromToko: Candidate<CatalogPaketItem | CatalogProdukItem>[] = [];
  for (const product of getMarketplaceProducts()) {
    if (packageListings.has(product.id) || product.stock !== 'ready' || isQuoteListing(product.name)) continue;
    if (!product.etalaseIds.some((id) => pcShelves.has(id))) continue;
    const kind = analyzeUseCases({ name: product.name, etalaseIds: product.etalaseIds });
    if (kind.useCases.length === 0) continue;
    fromToko.push({ item: withUnitPhoto(toProdukItem(product)), priceIdr: product.priceIdr, source: 'toko', useCases: kind.useCases, aiStarter: kind.aiStarter });
  }
  return [...fromPaket, ...fromToko];
}

/** Isi bagian Toko di Beranda: paket dan produk terlaris. */
export async function getHomeCatalog(
  productLimit = 12
): Promise<{ paket: CatalogPaketItem[]; produk: CatalogProdukItem[] }> {
  return {
    paket: (await getPaketItems()).slice(0, 6),
    produk: getTopSellers(productLimit).map(toProdukItem),
  };
}
