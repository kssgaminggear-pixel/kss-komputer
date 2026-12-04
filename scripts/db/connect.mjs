/** Koneksi bersama untuk skrip database: Postgres bila DATABASE_URL ada, selain itu PGlite di .data/. */
import path from 'node:path';
import nextEnv from '@next/env';

export const ROOT = path.resolve(import.meta.dirname, '..', '..');
export const LOCAL_DIR = path.join(ROOT, '.data', 'pglite');
export const MIGRATIONS = path.join(ROOT, 'drizzle');

/** Memuat .env* seperti Next (mode dev kecuali NODE_ENV=production). */
export function loadEnv() {
  nextEnv.loadEnvConfig(ROOT, process.env.NODE_ENV !== 'production', { info: () => {}, error: console.error });
}

/** Mengembalikan fungsi query berparameter ($1, $2) yang sama untuk kedua driver. */
export async function connect() {
  if (process.env.DATABASE_URL) {
    const { default: postgres } = await import('postgres');
    const { drizzle } = await import('drizzle-orm/postgres-js');
    const { migrate } = await import('drizzle-orm/postgres-js/migrator');
    const client = postgres(process.env.DATABASE_URL, { prepare: false, max: 1, onnotice: () => {} });
    return {
      target: 'postgres',
      migrate: () => migrate(drizzle(client), { migrationsFolder: MIGRATIONS }),
      transaction: (work) => client.begin((tx) => work(async (text, params = []) => [...(await tx.unsafe(text, params))])),
      close: () => client.end(),
    };
  }

  const { lockDataDir } = await import('../../src/lib/data/drivers/pglite-lock.ts');
  const { PGlite } = await import('@electric-sql/pglite');
  const { drizzle } = await import('drizzle-orm/pglite');
  const { migrate } = await import('drizzle-orm/pglite/migrator');
  const release = lockDataDir(LOCAL_DIR);
  const client = new PGlite(LOCAL_DIR);
  return {
    target: 'database lokal (.data/pglite)',
    migrate: () => migrate(drizzle(client), { migrationsFolder: MIGRATIONS }),
    transaction: (work) => client.transaction((tx) => work(async (text, params = []) => (await tx.query(text, params)).rows)),
    close: async () => {
      await client.close();
      release();
    },
  };
}
