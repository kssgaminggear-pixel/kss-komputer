import 'server-only';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import type { Db } from '../db';
import * as schema from '../schema';

/** `prepare: false` aman untuk pooler; satu koneksi per instance serverless. Migrasi lewat `db:migrate`. */
export function openPostgres(url: string): Db {
  const client = postgres(url, { prepare: false, max: 1 });
  return drizzle(client, { schema }) as unknown as Db;
}
