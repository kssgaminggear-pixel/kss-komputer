/** Gambar yang sudah ada di public/images, bisa dipilih tanpa unggah. Hanya untuk server. */
import 'server-only';
import { MEDIA_MANIFEST } from './resolve';
import slots from './slots.json';
import type { LibraryItem } from './library';

export function builtinMedia(): LibraryItem[] {
  const slotAlt = new Map(Object.values(slots).map((slot) => [slot.desktop, slot.alt]));
  return Object.entries(MEDIA_MANIFEST)
    .filter(([url, entry]) => entry.kind !== 'brand' && !url.endsWith('.svg') && !url.startsWith('/images/3d/'))
    .map(([url, entry]) => ({
      url,
      alt: entry.alt || slotAlt.get(url) || '',
      kind: entry.kind === 'illustration' ? 'illustration' : 'photo',
      width: entry.width,
      height: entry.height,
    }));
}
