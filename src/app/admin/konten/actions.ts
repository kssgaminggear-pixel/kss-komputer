'use server';

/** Setiap aksi bisa dipanggil langsung lewat POST: sesi, izin, kunci, dan isi diperiksa ulang. */
import { refresh, updateTag } from 'next/cache';
import { isEditableKey, type ActionResult, type EditableKey } from '@/lib/content/editor';
import { CONTENT_SCHEMAS } from '@/lib/content/schemas';
import type { ContentMap } from '@/lib/content/types';
import { authorizeContentWrite } from '@/lib/dal/content';
import { getRepos } from '@/lib/data';
import { ConflictError, NotFoundError } from '@/lib/data/errors';
import type { Actor, ContentRepository } from '@/lib/data/repos/types';

async function run<T>(
  key: unknown,
  task: (content: ContentRepository, key: EditableKey, actor: Actor) => Promise<ActionResult<T>>
): Promise<ActionResult<T>> {
  const auth = await authorizeContentWrite();
  if (!auth.ok) return { ok: false, error: auth.error };
  if (!isEditableKey(key)) return { ok: false, error: 'Konten tidak dikenal.' };
  try {
    return await task((await getRepos()).content, key, auth.actor);
  } catch (error) {
    if (error instanceof ConflictError || error instanceof NotFoundError) return { ok: false, error: error.message };
    console.error('Aksi konten gagal', error);
    return { ok: false, error: 'Gagal menyimpan. Coba lagi.' };
  }
}

function parse(key: EditableKey, value: unknown) {
  const result = CONTENT_SCHEMAS[key].safeParse(value);
  if (result.success) return result.data as ContentMap[EditableKey];
  throw new ConflictError(`Isi belum sah: ${result.error.issues[0].message}`);
}

export async function saveDraftAction(key: EditableKey, value: unknown): Promise<ActionResult> {
  return run(key, async (content, safeKey, actor) => {
    await content.saveDraft(safeKey, parse(safeKey, value), actor);
    refresh();
    return { ok: true, message: 'Draf disimpan.' };
  });
}

export async function publishAction(key: EditableKey, value: unknown): Promise<ActionResult> {
  return run(key, async (content, safeKey, actor) => {
    await content.saveDraft(safeKey, parse(safeKey, value), actor);
    const { version } = await content.publish(safeKey, actor);
    updateTag(`content:${safeKey}`);
    return { ok: true, message: `Terbit (versi ${version}). Situs sudah memakai isi ini.` };
  });
}

export async function discardDraftAction(key: EditableKey): Promise<ActionResult<{ value: unknown }>> {
  return run(key, async (content, safeKey, actor) => {
    await content.discardDraft(safeKey, actor);
    refresh();
    return { ok: true, message: 'Draf dibuang.', value: await content.get(safeKey) };
  });
}

export async function rollbackAction(key: EditableKey, revisionId: string): Promise<ActionResult<{ value: unknown }>> {
  return run(key, async (content, safeKey, actor) => {
    await content.rollback(safeKey, String(revisionId), actor);
    await content.discardDraft(safeKey, actor);
    updateTag(`content:${safeKey}`);
    return { ok: true, message: 'Versi lama diterbitkan lagi.', value: await content.get(safeKey) };
  });
}
