/** Akses konten dan media untuk admin: sesi dan izin diperiksa di sini. */
import 'server-only';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import type { EditorData, EditableKey } from '@/lib/content/editor';
import { todayWib } from '@/lib/content/schedule';
import type { ContentMap } from '@/lib/content/types';
import { getRepos } from '@/lib/data';
import { getStorageStatus } from '@/lib/data/mode';
import type { Actor, MediaAsset } from '@/lib/data/repos/types';
import { builtinMedia } from '@/lib/media/builtin';
import type { LibraryItem, MediaLibrary } from '@/lib/media/library';
import { getMediaStorage } from '@/lib/media/storage';
import { can, getAdmin, requireAdmin, type AdminUser } from './admin';

const OFF_REASON =
  'Penyimpanan belum aktif di server ini, jadi isi hanya bisa dilihat. Situs publik tetap memakai isi bawaan.';
const ROLE_REASON = 'Peran akun Anda hanya bisa melihat konten.';

export async function requireContentReader(): Promise<AdminUser> {
  const user = await requireAdmin();
  if (!can(user, 'content.read')) redirect('/admin');
  return user;
}

/** Untuk Server Action dan Route Handler: tidak mengalihkan, mengembalikan alasan. */
export async function authorizeContentWrite(): Promise<
  { ok: true; actor: Actor } | { ok: false; status: 401 | 403 | 503; error: string }
> {
  const user = await getAdmin();
  if (!user) return { ok: false, status: 401, error: 'Sesi habis. Masuk lagi.' };
  if (!can(user, 'content.write')) return { ok: false, status: 403, error: ROLE_REASON };
  if (!getStorageStatus().writable) return { ok: false, status: 503, error: OFF_REASON };
  return { ok: true, actor: { kind: 'admin', id: user.id } };
}

export function readOnlyReason(user: AdminUser): string | undefined {
  if (!getStorageStatus().writable) return OFF_REASON;
  return can(user, 'content.write') ? undefined : ROLE_REASON;
}

export async function getEditorData<K extends EditableKey>(key: K): Promise<EditorData<K>> {
  const user = await requireContentReader();
  await connection();
  const { content } = await getRepos();
  const [value, published, status, revisions] = await Promise.all([
    content.get(key, { draft: true }),
    content.get(key),
    content.state(key),
    content.revisions(key, 10),
  ]);
  const reason = readOnlyReason(user);
  return {
    value,
    published,
    status: { ...status, publishedAt: status.publishedAt?.toISOString() ?? null },
    revisions: revisions.map((row) => ({
      id: row.id,
      version: row.version,
      createdAt: row.createdAt.toISOString(),
      value: row.value as ContentMap[K],
    })),
    canEdit: !reason,
    reason,
    today: todayWib(),
  };
}

export const toLibraryItem = (asset: MediaAsset): LibraryItem => ({
  id: asset.id,
  url: asset.url,
  alt: asset.alt,
  kind: asset.kind,
  source: asset.source,
  width: asset.width,
  height: asset.height,
});

export async function getMediaLibrary(): Promise<MediaLibrary> {
  const user = await requireContentReader();
  await connection();
  const status = getStorageStatus();
  const uploads =
    status.mode === 'off' ? [] : (await (await getRepos()).media.list({ pageSize: 100 })).items.map(toLibraryItem);
  const reason =
    readOnlyReason(user) ??
    (getMediaStorage()
      ? undefined
      : 'Unggah belum aktif: tempat simpan berkas (Vercel Blob) belum diatur. Pilih gambar bawaan situs.');
  return { uploads, builtin: builtinMedia(), canUpload: !reason, uploadReason: reason };
}
