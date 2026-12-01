import { getSlot } from '@/lib/media/slots';

/**
 * Foto unit paket rakitan KSS.
 * Dipotong dari foto listing Tokopedia KSS Komputer ke bagian unit PC agar tidak
 * memuat teks promo. Paket tanpa foto di data sinkron memakai gambar cadangan.
 */
const PACKAGE_IMAGE_BY_SLUG: Record<string, string> = {
  'kss-paket-bronze': '/images/tokopedia/paket-bronze-unit.webp',
  'kss-paket-silver': '/images/tokopedia/paket-silver-unit.webp',
};

/** Foto asli yang didaftarkan di slot `paket.<slug>` menggantikan potongan foto etalase. */
export function getPackageImage(slug: string): string | undefined {
  return getSlot(`paket.${slug}`)?.desktop ?? PACKAGE_IMAGE_BY_SLUG[slug];
}
