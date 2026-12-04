/**
 * Membuat akun admin: npm run admin:create -- --email a@b.id --name "Nama" [--role owner]
 * Sandi dibaca dari env ADMIN_CREATE_PASSWORD atau ditanyakan; tidak lewat argumen
 * agar tidak tersimpan di riwayat shell.
 */
import { randomUUID } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';
import { hashPassword, passwordProblem } from '../src/lib/auth/password.ts';
import { connect, loadEnv } from './db/connect.mjs';

loadEnv();

const { values } = parseArgs({
  options: { email: { type: 'string' }, name: { type: 'string' }, role: { type: 'string', default: 'owner' } },
});

const prompt = process.stdin.isTTY ? createInterface({ input: process.stdin, output: process.stdout }) : null;
const ask = async (value, question) => value || (prompt ? (await prompt.question(question)).trim() : '');

const email = (await ask(values.email, 'Email: ')).toLowerCase();
const name = await ask(values.name, 'Nama: ');
const password = await ask(process.env.ADMIN_CREATE_PASSWORD, 'Sandi (terlihat saat diketik): ');
prompt?.close();

const problem = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ? 'Email tidak sah.'
  : !name
    ? 'Nama wajib diisi.'
    : !['owner', 'staff', 'technician', 'viewer'].includes(values.role)
      ? 'Peran harus owner, staff, technician, atau viewer.'
      : passwordProblem(password);
if (problem) {
  console.error(problem);
  process.exit(1);
}

const passwordHash = await hashPassword(password);
const db = await connect();
try {
  // Postgres terkelola hanya dimigrasi lewat db:migrate.
  if (!process.env.DATABASE_URL) await db.migrate();
  const created = await db.transaction(async (query) => {
    const id = randomUUID();
    const rows = await query(
      `insert into users (id, kind, name, email, password_hash, role)
       values ($1, 'admin', $2, $3, $4, $5) on conflict do nothing returning id`,
      [id, name, email, passwordHash, values.role]
    );
    if (rows.length === 0) return false;
    await query(
      `insert into audit_log (id, actor_id, action, entity, entity_id) values ($1, 'cli', 'admin.create', 'user', $2)`,
      [randomUUID(), id]
    );
    return true;
  });
  if (!created) {
    console.error('Email sudah terdaftar.');
    process.exitCode = 1;
  } else {
    console.log(`Admin ${values.role} dibuat di ${db.target}.`);
  }
} finally {
  await db.close();
}
