import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { draftMode } from 'next/headers';
import { getRepos } from '@/lib/data';
import { getStorageStatus } from '@/lib/data/mode';
import { getStaticContent } from '@/lib/data/repos/static/content';
import type { ContentKey, ContentMap } from './types';

async function readContent<K extends ContentKey>(key: K): Promise<ContentMap[K]> {
  'use cache';
  cacheTag(`content:${key}`);
  cacheLife('max');
  const { isEnabled } = await draftMode();
  return (await getRepos()).content.get(key, { draft: isEnabled });
}

/**
 * Konten publik. Terbitkan memanggil `updateTag('content:'+key)`; draft mode melewati cache.
 * Mode `off` tidak punya yang bisa berubah, jadi dibaca langsung tanpa `'use cache'`:
 * halaman tetap statis seperti sebelumnya (`'use cache'` menahan prefetch pada kunjungan ulang).
 */
export async function getContent<K extends ContentKey>(key: K): Promise<ContentMap[K]> {
  return getStorageStatus().mode === 'off' ? getStaticContent(key) : readContent(key);
}
