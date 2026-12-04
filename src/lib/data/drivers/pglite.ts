import 'server-only';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import type { Db } from '../db';
import * as schema from '../schema';
import { lockDataDir } from './pglite-lock';

/** `dataDir` kosong = database di memori (tes dan mode demo). Migrasi jalan otomatis. */
export async function openPglite(dataDir?: string): Promise<{ db: Db; close: () => Promise<void> }> {
  const release = dataDir ? lockDataDir(dataDir) : undefined;
  const client = new PGlite(dataDir);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.join(/* turbopackIgnore: true */ process.cwd(), 'drizzle') });
  return {
    db: db as unknown as Db,
    close: async () => {
      await client.close();
      release?.();
    },
  };
}
