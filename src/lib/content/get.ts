import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { draftMode } from 'next/headers';
import { getRepos } from '@/lib/data';
import type { ContentKey, ContentMap } from './types';

/** Konten publik. Terbitkan memanggil `updateTag('content:'+key)`; draft mode melewati cache. */
export async function getContent<K extends ContentKey>(key: K): Promise<ContentMap[K]> {
  'use cache';
  cacheTag(`content:${key}`);
  cacheLife('max');
  const { isEnabled } = await draftMode();
  return (await getRepos()).content.get(key, { draft: isEnabled });
}
