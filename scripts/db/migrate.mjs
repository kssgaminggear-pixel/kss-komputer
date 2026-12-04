/**
 * Menjalankan migrasi di `drizzle/`.
 * `--if-database` (dipakai prebuild): tidak melakukan apa pun tanpa DATABASE_URL.
 */
import { connect, loadEnv } from './connect.mjs';

loadEnv();

const skip = !process.env.DATABASE_URL && (process.argv.includes('--if-database') || process.env.NODE_ENV === 'production');
if (skip) {
  console.log('db:migrate dilewati: DATABASE_URL tidak ada.');
} else {
  const db = await connect();
  try {
    await db.migrate();
    console.log(`Migrasi selesai pada ${db.target}.`);
  } finally {
    await db.close();
  }
}
