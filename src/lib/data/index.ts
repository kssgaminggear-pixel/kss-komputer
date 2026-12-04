import 'server-only';
import { getDb } from './mode';
import { createDrizzleRepos } from './repos/drizzle';
import { createStaticRepos } from './repos/static';
import type { Repos } from './repos/types';

/** Satu-satunya pintu ke repositori; dipanggil dari DAL, bukan dari komponen. */
export async function getRepos(): Promise<Repos> {
  const db = await getDb();
  return db ? createDrizzleRepos(db) : createStaticRepos();
}
