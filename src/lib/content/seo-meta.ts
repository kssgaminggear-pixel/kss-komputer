import 'server-only';
import type { Metadata } from 'next';
import { SEO_DEFAULTS } from '@/lib/seo-defaults';
import { getContent } from './get';
import type { SeoPageId } from './types';

/**
 * Metadata halaman: bawaan dari `seo-defaults.ts`, ditimpa isian admin bila ada.
 * Tanpa isian admin hasilnya sama persis dengan metadata statis sebelumnya.
 */
export async function pageMetadata(id: SeoPageId, extra: Metadata = {}): Promise<Metadata> {
  const base = SEO_DEFAULTS[id];
  const override = (await getContent('site.seo'))[id];
  const title = override?.title || base.title;
  const description = override?.description || base.description;
  const metadata: Metadata = { ...extra, title, description };
  if (override?.ogImage) {
    const images = [{ url: override.ogImage, alt: title }];
    metadata.openGraph = { title, description, images };
    metadata.twitter = { card: 'summary_large_image', title, description, images: [override.ogImage] };
  }
  return metadata;
}
