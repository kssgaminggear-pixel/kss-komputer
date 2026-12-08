import 'server-only';
import { getStorageStatus } from '@/lib/data/storage-status';
import { blobStorageAdapter } from './blob';
import { localStorageAdapter } from './local';
import type { MediaStorage } from './types';

/** `null` = unggah tidak tersedia; admin tetap bisa memilih gambar bawaan situs. */
export function getMediaStorage(env: Record<string, string | undefined> = process.env): MediaStorage | null {
  const { mode } = getStorageStatus(env);
  if (mode === 'off') return null;
  if (env.BLOB_READ_WRITE_TOKEN) return blobStorageAdapter;
  // Hosting sendiri: Postgres + folder unggahan di disk server.
  if (env.MEDIA_DIR?.trim()) return localStorageAdapter;
  return mode === 'postgres' ? null : localStorageAdapter;
}

export type { MediaStorage };
