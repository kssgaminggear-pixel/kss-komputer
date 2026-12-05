/**
 * Satu-satunya sumber harga checkout. Browser hanya mengirim jenis, ID, dan jumlah;
 * harga dibaca ulang dari data Toko, paket (total saja), dan jasa.
 */
import 'server-only';
import { findService, listPackages } from '@/lib/catalog/live';
import { isQuoteListing } from '@/lib/marketplace/display';
import { getMarketplaceProducts } from '@/lib/marketplace/server';
import { getSlot } from '@/lib/media/slots';
import { getPackageImage } from '@/lib/package-images';
import { MAX_QTY, type CartIssue, type CartQuote, type CartRef, type QuoteLine } from './types';

type Priced = Pick<QuoteLine, 'name' | 'image' | 'unitPriceIdr'> | { reason: string };

async function priceOne({ kind, id }: CartRef): Promise<Priced> {
  if (kind === 'produk') {
    const product = getMarketplaceProducts().find((item) => item.id === id);
    if (!product) return { reason: 'Produk tidak lagi tersedia.' };
    if (product.stock !== 'ready') return { reason: 'Stok habis.' };
    if (isQuoteListing(product.name) || product.priceIdr <= 0) return { reason: 'Harga ditanyakan lewat WhatsApp.' };
    return { name: product.name, image: product.image || null, unitPriceIdr: product.priceIdr };
  }
  if (kind === 'paket') {
    const pkg = (await listPackages()).find((item) => item.slug === id);
    if (!pkg || pkg.totalBundlePrice <= 0) return { reason: 'Paket tidak lagi tersedia.' };
    return {
      name: pkg.name,
      image: pkg.gallery?.[0] ?? getPackageImage(pkg.slug) ?? null,
      unitPriceIdr: pkg.totalBundlePrice,
    };
  }
  const service = await findService(id);
  if (!service) return { reason: 'Jasa tidak lagi tersedia.' };
  if (!service.price) return { reason: 'Harga jasa ini ditanyakan lewat WhatsApp.' };
  return {
    name: `${service.title} (biaya jasa mulai)`,
    image: service.image?.desktop ?? getSlot(`jasa.${service.slug}`)?.desktop ?? null,
    unitPriceIdr: service.price,
  };
}

export async function priceCart(refs: CartRef[]): Promise<CartQuote> {
  // Baris ganda digabung supaya batas jumlah tidak bisa dilewati.
  const merged = new Map<string, CartRef>();
  for (const { kind, id, qty } of refs) {
    const key = `${kind}:${id}`;
    merged.set(key, { kind, id, qty: Math.min(MAX_QTY, (merged.get(key)?.qty ?? 0) + qty) });
  }

  const lines: QuoteLine[] = [];
  const issues: CartIssue[] = [];
  for (const ref of merged.values()) {
    const priced = await priceOne(ref);
    if ('reason' in priced) issues.push({ kind: ref.kind, id: ref.id, reason: priced.reason });
    else lines.push({ ...ref, ...priced, lineTotalIdr: priced.unitPriceIdr * ref.qty });
  }
  return { lines, issues, subtotalIdr: lines.reduce((sum, line) => sum + line.lineTotalIdr, 0) };
}
