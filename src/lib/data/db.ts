import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import type * as schema from './schema';

/** Bentuk bersama driver PGlite, postgres-js, dan transaksi keduanya. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
