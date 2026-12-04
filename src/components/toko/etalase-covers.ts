import 'server-only';
import { getMarketplaceEtalase, getMarketplaceProducts } from '@/lib/marketplace/server';

/** Sampul tiap etalase: foto produk terlaris di etalase itu yang belum dipakai etalase lain. */
export function getEtalaseCovers(): Record<string, string> {
  const products = [...getMarketplaceProducts()].sort((a, b) => b.sold - a.sold);
  const used = new Set<string>();
  const covers: Record<string, string> = {};
  for (const shelf of [...getMarketplaceEtalase()].sort((a, b) => b.count - a.count)) {
    const product = products.find((item) => item.image && !used.has(item.image) && item.etalaseIds.includes(shelf.id));
    if (!product) continue;
    used.add(product.image);
    covers[shelf.id] = product.image;
  }
  return covers;
}
