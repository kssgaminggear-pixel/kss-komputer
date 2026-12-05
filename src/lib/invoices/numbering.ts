/** Nomor `INV/KSS/YYYY/MM/0001`: berurutan per bulan (WIB), tidak pernah dipakai ulang. */
import { sql } from 'drizzle-orm';
import type { Db } from '@/lib/data/db';
import { counters } from '@/lib/data/schema';

/** Panggil di dalam transaksi penerbitan: bila penerbitan gagal, penghitung ikut batal. */
export async function nextInvoiceNumber(db: Db, issuedAt: Date): Promise<string> {
  const [year, month] = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
  })
    .format(issuedAt)
    .split('-');
  const [counter] = await db
    .insert(counters)
    .values({ name: `invoice:${year}-${month}`, value: 1 })
    .onConflictDoUpdate({ target: counters.name, set: { value: sql`${counters.value} + 1` } })
    .returning();
  return `INV/KSS/${year}/${month}/${String(counter.value).padStart(4, '0')}`;
}

/** Nomor berisi garis miring, jadi di alamat dipakai bentuk bertanda hubung. */
export const invoiceSlug = (number: string): string => number.replaceAll('/', '-');

export function numberFromSlug(slug: string): string | null {
  const match = /^INV-KSS-(\d{4})-(\d{2})-(\d{4,})$/.exec(slug);
  return match ? `INV/KSS/${match[1]}/${match[2]}/${match[3]}` : null;
}
