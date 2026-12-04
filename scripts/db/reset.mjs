/** Menghapus database lokal. Tidak pernah menyentuh Postgres. */
import { rmSync } from 'node:fs';
import { lockDataDir } from '../../src/lib/data/drivers/pglite-lock.ts';
import { LOCAL_DIR, loadEnv } from './connect.mjs';

loadEnv();

if (process.env.DATABASE_URL || process.env.NODE_ENV === 'production') {
  console.error('db:reset hanya untuk database lokal (tanpa DATABASE_URL, bukan produksi).');
  process.exit(1);
}

const release = lockDataDir(LOCAL_DIR);
rmSync(LOCAL_DIR, { recursive: true, force: true });
release();
console.log('Database lokal dihapus.');
