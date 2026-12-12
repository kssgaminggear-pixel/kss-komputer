import {
  HardwarePart,
  PublicHardwarePart,
} from './types';
import { analyzeUseCases, specsToText, type UseCase } from './catalog/use-case';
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
  /** Foto pilihan admin (yang pertama jadi sampul); kosong = foto bawaan. */
  gallery?: string[];
  /** Jenis PC (otomatis dari spesifikasi atau timpaan admin); kosong = tidak tampil di pemandu. */
  useCases: UseCase[];
  /** AI dengan VRAM 8GB, tampil sebagai pil "AI pemula". */
  aiStarter?: boolean;
}

/**
 * Baris spesifikasi dari penyimpanan admin: hanya kategori, label, dan nama yang disalin,
 * jadi field lain (termasuk harga) yang terselip di data tersimpan tidak ikut ke publik.
 * Bentuk yang tidak sah dianggap tidak ada (null) agar isi asli dipakai.
 */
export function sanitizeSpecRows(raw: unknown): PackageSpec[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const rows: PackageSpec[] = [];
  for (const row of raw) {
    if (typeof row !== 'object' || row === null) return null;
    const { category, label, name } = row as Record<string, unknown>;
    if (typeof category !== 'string' || typeof label !== 'string' || typeof name !== 'string') return null;
    rows.push({ category: category as PackageSpec['category'], label, name });
  }
  return rows;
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
  const kind = analyzeUseCases({ name: pkg.name, specText: specsToText(pkg.specs) });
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
    useCases: kind.useCases,
    aiStarter: kind.aiStarter || undefined,
  };
}

