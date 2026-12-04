/** Vercel Blob; aktif hanya bila BLOB_READ_WRITE_TOKEN ada. */
import 'server-only';
import type { MediaStorage } from './types';

export const blobStorageAdapter: MediaStorage = {
  id: 'blob',
  async put({ bytes, mime, name }) {
    const { put } = await import('@vercel/blob');
    const blob = await put(`uploads/${name}.webp`, Buffer.from(bytes), { access: 'public', contentType: mime });
    return { key: blob.url, url: blob.url };
  },
  async remove(key) {
    const { del } = await import('@vercel/blob');
    await del(key);
  },
};
