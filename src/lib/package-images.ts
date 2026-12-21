import { getSlot } from '@/lib/media/slots';

/**
 * Foto unit paket rakitan KSS.
 * Dipotong dari foto listing Tokopedia KSS Komputer ke bagian unit PC agar tidak
 * memuat teks promo.
 */
const PACKAGE_IMAGE_BY_SLUG: Record<string, string> = {
  'kss-paket-bronze': '/images/tokopedia/paket-bronze-unit.webp',
  'kss-paket-silver': '/images/tokopedia/paket-silver-unit.webp',
  'kss-pc-i5-12400f-gtx-1660-super': '/images/tokopedia/pc-i5-12400f-unit.webp',
  'kss-pc-i7-12700f-rx-7600': '/images/tokopedia/pc-i7-12700f-unit.webp',
  'kss-pc-i7-14700kf-rtx-5060-ti': '/images/tokopedia/pc-i7-14700kf-unit.webp',
  'kss-pc-i9-14900k-rtx-5070': '/images/tokopedia/pc-i9-14900k-unit.webp',
  'kss-pc-i5-14400-kantor': '/images/tokopedia/pc-i5-14400-kantor-unit.webp',
  'kss-paket-gold': '/images/tokopedia/pc-gold-unit.webp',
  'kss-paket-platinum': '/images/tokopedia/pc-platinum-unit.webp',
};

/** Foto asli yang didaftarkan di slot `paket.<slug>` menggantikan potongan foto etalase. */
export function getPackageImage(slug: string): string | undefined {
  return getSlot(`paket.${slug}`)?.desktop ?? PACKAGE_IMAGE_BY_SLUG[slug];
}
