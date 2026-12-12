/** Mode `off`: baca dari berkas repo seperti sekarang; semua tulis dan transaksi ditolak. */
import { getPublicPrebuiltBySlug, getPublicPrebuilts, getPublicServiceBySlug, getPublicServices } from '@/lib/server-catalog';
import { StorageDisabledError } from '../../errors';
import { serviceFromStatic } from '../shared-catalog';
import type { Repos } from '../types';
import { getStaticContent } from './content';

const disabled = async (): Promise<never> => {
  throw new StorageDisabledError();
};

/** Repo tanpa sumber berkas: setiap metodenya menolak. */
function disabledRepo<T extends object>(): T {
  return new Proxy({} as T, {
    // `then` harus kosong agar objek tidak dianggap Promise.
    get: (_target, property) => (property === 'then' ? undefined : disabled),
  });
}

export function createStaticRepos(): Repos {
  return {
    content: {
      get: async (key) => getStaticContent(key),
      state: async () => ({ hasDraft: false, draftVersion: 0, publishedVersion: 0, publishedAt: null }),
      revisions: async () => [],
      saveDraft: disabled,
      publish: disabled,
      discardDraft: disabled,
      rollback: disabled,
    },
    services: {
      listPublic: async () => getPublicServices(),
      getPublic: async (slug) => getPublicServiceBySlug(slug) ?? null,
      // Baca saja, agar admin mode `off` tetap bisa melihat isinya.
      listAdmin: async () => getPublicServices().map(serviceFromStatic),
      upsert: disabled,
      reorder: disabled,
    },
    packages: {
      listAdmin: async () => getPublicPrebuilts().map((base) => ({ base, overlay: null, useCases: base.useCases, useCaseSource: 'auto' as const })),
      reorder: disabled,
      listPublic: async () => getPublicPrebuilts(),
      getPublic: async (slug) => getPublicPrebuiltBySlug(slug) ?? null,
      upsertOverlay: disabled,
    },
    media: disabledRepo(),
    users: disabledRepo(),
    sessions: disabledRepo(),
    orders: disabledRepo(),
    payments: disabledRepo(),
    invoices: disabledRepo(),
    tickets: disabledRepo(),
    quotes: disabledRepo(),
    audit: disabledRepo(),
    rateLimit: disabledRepo(),
  };
}
