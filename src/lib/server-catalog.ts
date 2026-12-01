import 'server-only';
import {
  MOCK_BUILD_TRACKINGS,
  MOCK_CONSULTATION_QUOTES,
  MOCK_HARDWARE_PARTS,
  MOCK_SERVICES,
} from './mock-data';
import {
  BuildOrderTracking,
  PublicBuildTracking,
  PublicHardwarePart,
  ServicePackage,
} from './types';
import {
  PublicPrebuiltPCDTO,
  sanitizeHardwarePartForPublic,
  sanitizeQuoteForPublic,
  sanitizeStorePackageForPublic,
} from './sanitizer';
import { STORE_PACKAGES } from './store-packages';
import { getActiveListing } from './marketplace/server';

/**
 * Katalog publik sisi server.
 *
 * HANYA boleh diimpor dari Server Component atau Route Handler.
 * Modul ini yang menjadi satu-satunya jembatan ke `mock-data.ts`
 * (yang berisi `costPrice`/`sellPrice`).
 */

export function getPublicHardwareParts(): PublicHardwarePart[] {
  return MOCK_HARDWARE_PARTS.map(sanitizeHardwarePartForPublic);
}

export function getPublicServices(): ServicePackage[] {
  return MOCK_SERVICES;
}

export function getPublicServiceBySlug(slug: string): ServicePackage | undefined {
  return MOCK_SERVICES.find((service) => service.slug === slug);
}

export function getPublicServiceSlugs(): string[] {
  return MOCK_SERVICES.map((service) => service.slug);
}

/** Paket yang listing-nya tidak lagi aktif di data sinkron tidak ditampilkan. */
export function getPublicPrebuilts(): PublicPrebuiltPCDTO[] {
  return STORE_PACKAGES.flatMap((pkg) => {
    const listing = getActiveListing(pkg.listingId);
    return listing && listing.priceIdr > 0 ? [sanitizeStorePackageForPublic(pkg, listing)] : [];
  });
}

export function getPublicPrebuiltBySlug(slug: string): PublicPrebuiltPCDTO | undefined {
  return getPublicPrebuilts().find((pkg) => pkg.slug === slug);
}

/** Nomor WhatsApp tidak dikirim ke browser karena halaman tidak menampilkannya. */
export function getPublicBuildTrackings(): PublicBuildTracking[] {
  return MOCK_BUILD_TRACKINGS.map((tracking) => {
    const shown: Partial<BuildOrderTracking> = { ...tracking };
    delete shown.customerWa;
    return shown as PublicBuildTracking;
  });
}

export function getPublicQuoteByCode(code: string) {
  const clean = code.trim().toUpperCase();
  const quote = MOCK_CONSULTATION_QUOTES.find(
    (item) => item.quoteCode.toUpperCase() === clean
  );
  return quote ? sanitizeQuoteForPublic(quote) : undefined;
}

export function getPublicQuoteCodes(): string[] {
  return MOCK_CONSULTATION_QUOTES.map((quote) => quote.quoteCode);
}
