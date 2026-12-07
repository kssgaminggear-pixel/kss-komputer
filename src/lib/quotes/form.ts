/** Isian formulir penawaran admin. Murni: dipakai server dan klien. */
import { z } from 'zod';

export const MAX_PRICE = 2_000_000_000;

/** "1.500.000" atau "1500000" menjadi angka; selain itu `null`. */
export function parseRupiah(value: string): number | null {
  const digits = value.replace(/[.\s]/g, '');
  if (!/^\d{1,10}$/.test(digits)) return null;
  const number = Number(digits);
  return number > 0 && number <= MAX_PRICE ? number : null;
}

const qty = z.number().int().min(1).max(99);
const ref = z.string().trim().min(1).max(160);
const text = z.string().trim().min(2, 'Nama barang minimal 2 karakter.').max(160, 'Nama barang maksimal 160 karakter.');

export const rawItemSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('paket'), id: ref, qty }),
  z.object({ type: z.literal('produk'), id: ref, qty }),
  z.object({ type: z.literal('jasa'), id: ref, qty }),
  /** Rakitan custom: total rakitan + daftar komponen tanpa harga satuan. */
  z.object({ type: z.literal('custom'), name: text, price: z.string().max(20), components: z.array(z.string().max(300)).max(60) }),
  z.object({ type: z.literal('lain'), name: text, price: z.string().max(20), qty }),
]);

export type RawQuoteItem = z.infer<typeof rawItemSchema>;

export const quoteFormSchema = z.object({
  customerName: z.string().trim().min(2, 'Nama pelanggan 2 sampai 80 karakter.').max(80, 'Nama pelanggan 2 sampai 80 karakter.'),
  phoneWa: z.string().trim().max(30),
  linkAccount: z.boolean(),
  validDays: z.number().int().min(1, 'Masa berlaku 1 sampai 60 hari.').max(60, 'Masa berlaku 1 sampai 60 hari.'),
  notes: z.string().trim().max(500, 'Catatan maksimal 500 karakter.'),
  items: z.array(rawItemSchema).min(1, 'Tambahkan minimal satu baris.').max(20, 'Maksimal 20 baris.'),
});

export type QuoteForm = z.infer<typeof quoteFormSchema>;
