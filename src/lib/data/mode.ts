import 'server-only';
import path from 'node:path';
import { sql } from 'drizzle-orm';
import type { Db } from './db';
import { getStorageStatus } from './storage-status';

export { getStorageStatus, type StorageMode, type StorageStatus } from './storage-status';

// Disimpan di globalThis: bundel RSC dan Route Handler bisa memuat modul ini dua kali.
const store = globalThis as typeof globalThis & { __kssDb?: Promise<Db> };

async function openDb(): Promise<Db> {
  const { mode } = getStorageStatus();
  if (mode === 'postgres') {
    const { openPostgres } = await import('./drivers/postgres');
    return openPostgres(process.env.DATABASE_URL!);
  }

  const { openPglite } = await import('./drivers/pglite');
  const memory = mode === 'demo' || Boolean(process.env.VITEST);
  const { db } = await openPglite(
    memory ? undefined : path.join(/* turbopackIgnore: true */ process.cwd(), '.data', 'pglite')
  );
  if (mode === 'demo') {
    const { SAMPLE_STATEMENTS } = await import('./sample');
    for (const statement of SAMPLE_STATEMENTS) await db.execute(sql.raw(statement));
  }
  return db;
}

/** `null` pada mode `off`. Satu instance per proses, dibuka saat pertama dipakai. */
export async function getDb(): Promise<Db | null> {
  if (getStorageStatus().mode === 'off') return null;
  store.__kssDb ??= openDb().catch((error) => {
    store.__kssDb = undefined;
    throw error;
  });
  return store.__kssDb;
}
