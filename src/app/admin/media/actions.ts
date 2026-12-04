'use server';

import { refresh } from 'next/cache';
import type { ActionResult } from '@/lib/content/editor';
import { authorizeContentWrite } from '@/lib/dal/content';
import { getRepos } from '@/lib/data';
import { ConflictError, NotFoundError } from '@/lib/data/errors';
import { getMediaStorage } from '@/lib/media/storage';

const failure = (error: unknown): ActionResult => {
  if (error instanceof ConflictError || error instanceof NotFoundError) return { ok: false, error: error.message };
  console.error('Aksi media gagal', error);
  return { ok: false, error: 'Gagal. Coba lagi.' };
};

export async function updateMediaAction(id: string, alt: string): Promise<ActionResult> {
  const auth = await authorizeContentWrite();
  if (!auth.ok) return { ok: false, error: auth.error };
  try {
    await (await getRepos()).media.update(String(id), { alt: String(alt).slice(0, 200) }, auth.actor);
    refresh();
    return { ok: true, message: 'Teks alternatif disimpan.' };
  } catch (error) {
    return failure(error);
  }
}

export async function removeMediaAction(id: string): Promise<ActionResult> {
  const auth = await authorizeContentWrite();
  if (!auth.ok) return { ok: false, error: auth.error };
  try {
    const { media, content } = await getRepos();
    const asset = (await media.list({ pageSize: 100 })).items.find((item) => item.id === id);
    if (!asset) throw new NotFoundError('Media tidak ditemukan.');
    // Gambar yang masih dipakai (terbit atau draf) tidak boleh hilang dari situs.
    const used = await Promise.all(
      (['home.hero', 'promo.banners'] as const).flatMap((key) => [content.get(key), content.get(key, { draft: true })])
    );
    if (JSON.stringify(used).includes(JSON.stringify(asset.url))) {
      throw new ConflictError('Gambar masih dipakai slide atau banner. Ganti dulu, lalu hapus.');
    }
    await media.remove(asset.id, auth.actor);
    await getMediaStorage()?.remove(asset.key);
    refresh();
    return { ok: true, message: 'Gambar dihapus.' };
  } catch (error) {
    return failure(error);
  }
}
