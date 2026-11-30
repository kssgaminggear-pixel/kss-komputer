import { getMarketplaceProducts } from '@/lib/marketplace/server';

/** Daftar lengkap produk Toko untuk cari, urutkan, dan muat lagi. Hanya data statis, jadi dirender saat build. */
export function GET() {
  return Response.json(getMarketplaceProducts());
}
