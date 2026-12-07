/** Data yang dikirim server ke editor konten admin. */
import type { ContentKey, ContentMap } from './types';

/** Kunci yang sudah punya editor. */
export const EDITABLE_KEYS = [
  'site.wa',
  'site.labels',
  'home.blocks',
  'site.slots',
  'home.hero',
  'promo.banners',
  'site.announcement',
  'site.contact',
  'site.faq',
  'home.layout',
  'site.copy',
  'site.footer',
  'site.seo',
  'page.about',
  'page.policy.syarat',
  'page.policy.privasi',
  'page.policy.garansi',
  'page.policy.retur',
] as const;
export type EditableKey = (typeof EDITABLE_KEYS)[number];

export const isEditableKey = (key: unknown): key is EditableKey => (EDITABLE_KEYS as readonly unknown[]).includes(key);

export interface EditorStatus {
  hasDraft: boolean;
  draftVersion: number;
  publishedVersion: number;
  publishedAt: string | null;
}

export interface EditorRevision<K extends ContentKey> {
  id: string;
  version: number;
  createdAt: string;
  value: ContentMap[K];
}

export interface EditorData<K extends ContentKey> {
  value: ContentMap[K];
  published: ContentMap[K];
  status: EditorStatus;
  revisions: EditorRevision<K>[];
  canEdit: boolean;
  /** Alasan baca saja. */
  reason?: string;
  today: string;
}

export type ActionResult<T = Record<never, never>> = ({ ok: true; message: string } & T) | { ok: false; error: string };
