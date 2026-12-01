import {
  ConsultationQuote,
  HardwarePart,
  PublicHardwarePart,
} from './types';
import type { PackageSpec, StorePackage } from './store-packages';

/**
 * Public Hardware Part — aman dikirim ke client.
 * `costPrice`, `sellPrice`, dan alias `price` tidak pernah ikut.
 */
export type PublicHardwarePartDTO = PublicHardwarePart;

/**
 * Paket PC publik: satu harga total dan daftar komponen tanpa harga.
 */
export interface PublicPrebuiltPCDTO {
  id: string;
  name: string;
  slug: string;
  platform: StorePackage['platform'];
  description: string;
  highlights: string[];
  specs: PackageSpec[];
  totalBundlePrice: number;
  tokopediaUrl: string;
  featured?: boolean;
}

/**
 * Sanitize HardwarePart sebelum dikirim ke browser.
 * Tidak ada field harga yang disalin. Daftar field ditulis eksplisit agar
 * field harga baru tidak ikut terbawa.
 */
export function sanitizeHardwarePartForPublic(part: HardwarePart): PublicHardwarePart {
  return {
    id: part.id,
    sku: part.sku,
    name: part.name,
    slug: part.slug,
    brand: part.brand,
    category: part.category,
    stockStatus: part.stockStatus,
    wattage: part.wattage,
    warrantyYears: part.warrantyYears,
    officialDistributor: part.officialDistributor,
    specs: part.specs,
    updatedAt: part.updatedAt,
  };
}

/**
 * Sanitize paket toko. Field ditulis satu per satu; `listing` hanya menyumbang total dan tautan.
 */
export function sanitizeStorePackageForPublic(
  pkg: StorePackage,
  listing: { priceIdr: number; tokopediaUrl: string }
): PublicPrebuiltPCDTO {
  return {
    id: pkg.id,
    name: pkg.name,
    slug: pkg.slug,
    platform: pkg.platform,
    description: pkg.description,
    highlights: pkg.highlights,
    specs: pkg.specs.map(({ category, label, name }) => ({ category, label, name })),
    totalBundlePrice: listing.priceIdr,
    tokopediaUrl: listing.tokopediaUrl,
    featured: pkg.featured,
  };
}

/**
 * Sanitize ConsultationQuote untuk tampilan publik.
 */
export function sanitizeQuoteForPublic(quote: ConsultationQuote) {
  return {
    quoteCode: quote.quoteCode,
    customerName: quote.customerName,
    customerWa: quote.customerWa,
    usageNeed: quote.usageNeed,
    selectedParts: quote.selectedParts.map((p) => ({
      category: p.category,
      name: p.name,
      quantity: p.quantity,
    })),
    finalBundlePrice: quote.finalBundlePrice,
    totalWattage: quote.totalWattage,
    recommendedPsuWatt: quote.recommendedPsuWatt,
    notes: quote.notes,
    validUntil: quote.validUntil,
    createdAt: quote.createdAt,
  };
}

export type PublicQuoteDTO = ReturnType<typeof sanitizeQuoteForPublic>;
