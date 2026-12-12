'use server';

/** Setiap aksi bisa dipanggil langsung lewat POST: sesi, izin, dan isi diperiksa ulang. */
import { refresh, updateTag } from 'next/cache';
import { z } from 'zod';
import { packageInputSchema, serviceInputSchema } from '@/lib/catalog/admin-input';
import type { ActionResult } from '@/lib/content/editor';
import { authorizeContentWrite } from '@/lib/dal/content';
import { getRepos } from '@/lib/data';
import { ConflictError, NotFoundError } from '@/lib/data/errors';
import type { Actor, Repos } from '@/lib/data/repos/types';
import { builtinMedia } from '@/lib/media/builtin';

const idList = z.array(z.string().max(80)).max(100);

async function run(
  tag: 'services' | 'packages',
  task: (repos: Repos, actor: Actor) => Promise<string>
): Promise<ActionResult> {
  const auth = await authorizeContentWrite();
  if (!auth.ok) return { ok: false, error: auth.error };
  try {
    const message = await task(await getRepos(), auth.actor);
    updateTag(tag);
    refresh();
    return { ok: true, message };
  } catch (error) {
    if (error instanceof z.ZodError) return { ok: false, error: `Isi belum sah: ${error.issues[0].message}` };
    if (error instanceof ConflictError || error instanceof NotFoundError) return { ok: false, error: error.message };
    console.error('Aksi katalog gagal', error);
    return { ok: false, error: 'Gagal menyimpan. Coba lagi.' };
  }
}

export async function saveServiceAction(slug: string, value: unknown): Promise<ActionResult> {
  return run('services', async ({ services }, actor) => {
    const { image, includes, excludes, steps, ...fields } = serviceInputSchema.parse(value);
    const current = (await services.listAdmin()).find((row) => row.slug === slug);
    if (!current) throw new NotFoundError('Jasa tidak ditemukan.');
    await services.upsert(
      {
        slug: current.slug,
        sort: current.sort,
        mediaId: image?.mediaId ?? null,
        // Daftar kosong dihapus agar halaman jasa kembali ke teks bawaan.
        body: {
          ...current.body,
          image,
          includes: includes.length ? includes : undefined,
          excludes: excludes.length ? excludes : undefined,
          steps: steps.length ? steps : undefined,
        },
        ...fields,
        badge: fields.badge || null,
      },
      actor
    );
    return 'Tersimpan. Situs sudah memakai isi ini.';
  });
}

export async function reorderServicesAction(ids: string[]): Promise<ActionResult> {
  return run('services', async ({ services }, actor) => {
    await services.reorder(idList.parse(ids), actor);
    return 'Urutan jasa disimpan.';
  });
}

/** Foto paket tampil sebagai foto unit, jadi ilustrasi (termasuk gambar AI) ditolak. */
async function assertPhotos(repos: Repos, urls: string[]) {
  if (urls.length === 0) return;
  const uploads = (await repos.media.list({ kind: 'photo', pageSize: 100 })).items.filter((item) => item.source !== 'ai');
  const allowed = new Set([...uploads, ...builtinMedia().filter((item) => item.kind === 'photo')].map((item) => item.url));
  if (!urls.every((url) => allowed.has(url))) throw new ConflictError('Foto paket harus foto asli dari pustaka, bukan ilustrasi.');
}

export async function savePackageAction(slug: string, value: unknown): Promise<ActionResult> {
  return run('packages', async (repos, actor) => {
    const fields = packageInputSchema.parse(value);
    const current = (await repos.packages.listAdmin()).find((row) => row.base.slug === slug);
    if (!current) throw new NotFoundError('Paket tidak ditemukan.');
    await assertPhotos(repos, fields.gallery);
    const { base } = current;
    // Isian yang sama dengan aslinya disimpan kosong agar tetap mengikuti sinkron.
    const unlessSame = <T>(next: T, original: T) => (JSON.stringify(next) === JSON.stringify(original) ? null : next);
    await repos.packages.upsertOverlay(
      {
        slug,
        title: unlessSame(fields.title, base.name),
        description: unlessSame(fields.description, base.description),
        highlights: unlessSame(fields.highlights, base.highlights),
        specs: unlessSame(fields.specs, base.specs),
        gallery: fields.gallery.length ? fields.gallery : null,
        featured: unlessSame(fields.featured, Boolean(base.featured)),
        hidden: fields.hidden,
        priceOverrideIdr: fields.priceOverrideIdr,
        useCases: fields.useCases,
      },
      actor
    );
    return 'Tersimpan. Situs sudah memakai isi ini.';
  });
}

export async function reorderPackagesAction(slugs: string[]): Promise<ActionResult> {
  return run('packages', async ({ packages }, actor) => {
    await packages.reorder(idList.parse(slugs), actor);
    return 'Urutan paket disimpan.';
  });
}
