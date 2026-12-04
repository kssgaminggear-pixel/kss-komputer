/** Mengisi data contoh untuk dev. Ditolak di produksi; ke Postgres perlu `--allow-sample`. */
import { SAMPLE_STATEMENTS } from '../../src/lib/data/sample.ts';
import { seedRefusal } from '../../src/lib/data/storage-status.ts';
import { connect, loadEnv } from './connect.mjs';

// Diperiksa sebelum dan sesudah .env dimuat supaya NODE_ENV dari luar tetap dihormati.
const allowSample = process.argv.includes('--allow-sample');
loadEnv();

const refusal = seedRefusal(process.env, allowSample);
if (refusal) {
  console.error(refusal);
  process.exit(1);
}

const db = await connect();
try {
  await db.migrate();
  await db.transaction(async (query) => {
    for (const statement of SAMPLE_STATEMENTS) await query(statement);
  });
  console.log(`Data contoh ditulis ke ${db.target}.`);
} finally {
  await db.close();
}
