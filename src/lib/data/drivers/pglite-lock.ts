/**
 * PGlite berbasis berkas hanya aman dibuka satu proses. Kunci sederhana berisi PID
 * mencegah `npm run admin:create` menimpa data saat `npm run dev` masih jalan.
 * Berkas ini juga diimpor skrip Node, jadi hanya memakai modul bawaan.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'EPERM';
  }
}

export function lockDataDir(dataDir: string): () => void {
  const lockFile = `${dataDir}.lock`;
  mkdirSync(path.dirname(lockFile), { recursive: true });
  try {
    writeFileSync(lockFile, String(process.pid), { flag: 'wx' });
  } catch {
    const owner = Number(readFileSync(lockFile, 'utf8'));
    if (owner && owner !== process.pid && isAlive(owner)) {
      throw new Error(
        `Database lokal sedang dipakai proses lain (PID ${owner}). Hentikan "npm run dev" dulu, lalu ulangi.`
      );
    }
    writeFileSync(lockFile, String(process.pid));
  }
  const release = () => rmSync(lockFile, { force: true });
  process.once('exit', release);
  return release;
}
