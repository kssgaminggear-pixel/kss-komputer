/**
 * Unggahan ke disk, disajikan GET /api/media/[...key]. Folder: `MEDIA_DIR` (hosting
 * sendiri dengan Postgres), atau `.data/uploads` di mode lokal, atau folder sementara di demo.
 */
import 'server-only';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { getStorageStatus } from '@/lib/data/storage-status';
import type { MediaStorage } from './types';

const KEY = /^\d{4}\/\d{2}\/[a-z0-9-]+\.webp$/;

function root(): string {
  const dir = process.env.MEDIA_DIR?.trim();
  if (dir) return path.resolve(/* turbopackIgnore: true */ dir);
  // Preview demo berjalan di fungsi serverless: hanya folder sementara yang bisa ditulis.
  return getStorageStatus().mode === 'demo'
    ? path.join(os.tmpdir(), 'kss-uploads')
    : path.join(/* turbopackIgnore: true */ process.cwd(), '.data', 'uploads');
}

const resolveKey = (key: string) => (KEY.test(key) ? path.join(/* turbopackIgnore: true */ root(), key) : null);

export const localStorageAdapter: MediaStorage = {
  id: 'local',
  async put({ bytes, name }) {
    const now = new Date();
    const key = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${name}.webp`;
    const file = resolveKey(key);
    if (!file) throw new Error('Nama berkas tidak sah.');
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, bytes);
    return { key, url: `/api/media/${key}` };
  },
  async remove(key) {
    const file = resolveKey(key);
    if (file) await rm(file, { force: true });
  },
};

export async function readLocalMedia(key: string): Promise<Buffer | null> {
  const file = resolveKey(key);
  if (!file) return null;
  try {
    return await readFile(file);
  } catch {
    return null;
  }
}
