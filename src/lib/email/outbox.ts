import 'server-only';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { EmailMessage } from './index';

/** Pengganti email di mode lokal: berkas teks di `.data/outbox/` (tidak di-commit). */
export async function writeToOutbox(message: EmailMessage): Promise<void> {
  const dir = path.join(/* turbopackIgnore: true */ process.cwd(), '.data', 'outbox');
  await mkdir(dir, { recursive: true });
  await writeFile(
    path.join(dir, `${Date.now()}-${randomUUID()}.txt`),
    `Kepada: ${message.to}\nSubjek: ${message.subject}\n\n${message.text}\n`,
    'utf8'
  );
}
