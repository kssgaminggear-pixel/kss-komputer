import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getPackageImage } from '@/lib/package-images';
import { sanitizeHardwarePartForPublic } from '@/lib/sanitizer';
import {
  getPublicHardwareParts,
  getPublicPrebuiltBySlug,
  getPublicPrebuilts,
  getPublicServices,
} from '@/lib/server-catalog';
import { STORE_PACKAGES } from '@/lib/store-packages';
import type { HardwarePart } from '@/lib/types';
import products from '../../../data/marketplace/products.json';

const rawPart: HardwarePart = {
  id: 'cpu-1',
  sku: 'CPU-1',
  name: 'Ryzen 5 7600',
  slug: 'ryzen-5-7600',
  brand: 'AMD',
  category: 'cpu',
  costPrice: 2_100_000,
  sellPrice: 2_450_000,
  price: 2_450_000,
  retailPrice: 2_590_000,
  originalPrice: 2_700_000,
  stockStatus: 'ready',
  wattage: 65,
  warrantyYears: 3,
  specs: { socket: 'AM5' },
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const PART_PRICE_FIELD = /"(?:costPrice|sellPrice|retailPrice|originalPrice|price|priceIdr)":/;

describe('sanitizeHardwarePartForPublic', () => {
  it('tidak membawa field harga apa pun, termasuk retailPrice', () => {
    const result = sanitizeHardwarePartForPublic(rawPart);

    expect(Object.keys(result).filter((key) => /price/i.test(key))).toEqual([]);
  });
});

describe('DTO publik dari katalog', () => {
  it('daftar komponen tanpa harga', () => {
    expect(JSON.stringify(getPublicHardwareParts())).not.toMatch(PART_PRICE_FIELD);
  });

  it('paket hanya membawa harga total, sama dengan listing toko', () => {
    const packages = getPublicPrebuilts();
    expect(packages.map((pkg) => pkg.slug)).toEqual(STORE_PACKAGES.map((pkg) => pkg.slug));
    expect(JSON.stringify(packages)).not.toMatch(PART_PRICE_FIELD);

    for (const pkg of packages) {
      const source = STORE_PACKAGES.find((item) => item.slug === pkg.slug)!;
      const listing = products.find((item) => item.id === source.listingId)!;
      expect(pkg.totalBundlePrice).toBe(listing.priceIdr);
      expect(pkg.tokopediaUrl).toBe(listing.tokopediaUrl);
      expect(getPublicPrebuiltBySlug(pkg.slug)).toEqual(pkg);
    }
  });

  it('spek paket tidak memuat harga opsi, klaim garansi, atau perangkat lunak bonus', () => {
    expect(JSON.stringify(STORE_PACKAGES)).not.toMatch(/Rp|resmi|official|garansi|windows|office|adobe|corel/i);
  });
});

describe('harga jasa', () => {
  it('tidak ada angka rupiah atau janji gratis selama daftar harga toko belum diisi', () => {
    for (const service of getPublicServices()) {
      expect(service.price).toBeUndefined();
      expect(service.priceMax).toBeUndefined();
      expect(JSON.stringify(service)).not.toMatch(/Rp ?\d|gratis/i);
    }
  });
});

describe('foto paket', () => {
  it('setiap PC siap pakai punya foto yang ada di folder publik', () => {
    for (const pkg of getPublicPrebuilts()) {
      const image = getPackageImage(pkg.slug);
      expect(image, pkg.slug).toBeDefined();
      expect(existsSync(join(process.cwd(), 'public', image!)), image).toBe(true);
    }
  });
});
