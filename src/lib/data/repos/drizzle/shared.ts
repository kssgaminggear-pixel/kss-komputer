import { randomBytes, randomUUID, createCipheriv, createDecipheriv } from 'node:crypto';
import type { Db } from '../../db';
import { StorageDisabledError } from '../../errors';
import { auditLog } from '../../schema';
import type { AuditEntry, Page, PageQuery } from '../types';

export const newId = (): string => randomUUID();

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** Kode publik acak, mis. KSS-7F3K-9QTM. */
export function newCode(prefix: 'KSS' | 'SRV' | 'PNW'): string {
  const chars = [...randomBytes(8)].map((byte) => CROCKFORD[byte & 31]).join('');
  return `${prefix}-${chars.slice(0, 4)}-${chars.slice(4)}`;
}

export function paging({ page = 1, pageSize = 20 }: PageQuery) {
  const size = Math.min(Math.max(Math.trunc(pageSize), 1), 100);
  const current = Math.max(Math.trunc(page), 1);
  return { page: current, pageSize: size, offset: (current - 1) * size };
}

export const toPage = <T>(items: T[], total: number, p: { page: number; pageSize: number }): Page<T> => ({
  items,
  total,
  page: p.page,
  pageSize: p.pageSize,
});

const SECRET_KEY = /password|token|secret|hash|_?enc$/i;

function scrub(value: unknown): unknown {
  if (value === undefined || value === null) return null;
  return JSON.parse(JSON.stringify(value, (key, entry) => (SECRET_KEY.test(key) ? undefined : entry)));
}

/** Dipanggil dengan `tx` yang sama dengan mutasinya agar keduanya berhasil atau batal bersama. */
export async function writeAudit(db: Db, entry: AuditEntry): Promise<void> {
  await db.insert(auditLog).values({
    id: newId(),
    actorId: entry.actorId,
    action: entry.action,
    entity: entry.entity,
    entityId: entry.entityId,
    before: scrub(entry.before),
    after: scrub(entry.after),
  });
}

let ephemeralKey: Buffer | undefined;

function fieldKey(): Buffer {
  const configured = process.env.DATA_ENCRYPTION_KEY;
  if (configured) {
    const key = Buffer.from(configured, 'base64');
    if (key.length !== 32) throw new StorageDisabledError('DATA_ENCRYPTION_KEY harus 32 byte (base64).');
    return key;
  }
  // Demo hidup di memori, jadi kunci acak per proses cukup.
  if (process.env.STORAGE_MODE === 'demo' && process.env.VERCEL_ENV === 'preview') {
    return (ephemeralKey ??= randomBytes(32));
  }
  // Kunci tetap hanya untuk dev dan tes; produksi tanpa kunci menolak menyimpan data pribadi.
  if (process.env.NODE_ENV !== 'production') return Buffer.alloc(32, 'kss-dev-only');
  throw new StorageDisabledError('DATA_ENCRYPTION_KEY belum diatur.');
}

/** Kebalikan `encryptField`; `null` bila kosong atau tidak sah (kunci berganti, data rusak). */
export function decryptField(value: string): string | null {
  const [iv, tag, body] = value.split('.').map((part) => Buffer.from(part, 'base64url'));
  if (!iv || !tag || !body) return null;
  try {
    const decipher = createDecipheriv('aes-256-gcm', fieldKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(body), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}

/** AES-256-GCM: iv.tag.sandi dalam base64url. */
export function encryptField(value: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', fieldKey(), iv);
  const body = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), body].map((part) => part.toString('base64url')).join('.');
}
