/** Validasi isian katalog admin; dipakai klien (pesan inline) dan server. */
import { z } from 'zod';
import { mediaRefSchema } from '@/lib/content/schemas';
import { mentionsPrice, SPEC_CATEGORIES } from './spec-fields';
import { USE_CASES } from './use-case';

const text = (max: number) => z.string().trim().min(1, 'Wajib diisi').max(max, `Maksimal ${max} karakter`);
const price = z
  .number({ message: 'Harga harus angka rupiah' })
  .int('Harga harus bilangan bulat')
  .positive('Harga harus lebih dari nol')
  .max(1_000_000_000, 'Harga terlalu besar')
  .nullable();

export const serviceInputSchema = z.object({
  title: text(80),
  summary: text(600),
  duration: text(60),
  /** null = "tanya harga". */
  priceFromIdr: price,
  badge: z.string().trim().max(30, 'Maksimal 30 karakter').nullable(),
  features: z.array(text(120)).max(12, 'Maksimal 12 butir'),
  /** Kosong = pakai bawaan halaman jasa. */
  includes: z.array(text(160)).max(12, 'Maksimal 12 butir'),
  excludes: z.array(text(160)).max(12, 'Maksimal 12 butir'),
  steps: z.array(text(160)).max(8, 'Maksimal 8 langkah'),
  active: z.boolean(),
  image: mediaRefSchema.optional(),
});
export type ServiceFields = z.infer<typeof serviceInputSchema>;

const noPrice = (value: string) => !mentionsPrice(value);
const PRICE_MESSAGE = 'Jangan tulis harga di spesifikasi';

export const specRowSchema = z.object({
  category: z.enum(SPEC_CATEGORIES),
  label: text(40).refine(noPrice, PRICE_MESSAGE),
  name: text(120).refine(noPrice, PRICE_MESSAGE),
});

export const packageInputSchema = z.object({
  /** Daftar komponen paket, tanpa harga satuan (AGENTS.md 1.1). */
  specs: z
    .array(specRowSchema)
    .min(1, 'Minimal 1 komponen')
    .max(SPEC_CATEGORIES.length, `Maksimal ${SPEC_CATEGORIES.length} komponen`)
    .refine((rows) => new Set(rows.map((row) => row.category)).size === rows.length, 'Setiap jenis komponen cukup satu baris'),
  title: text(80),
  description: text(400),
  highlights: z.array(text(40)).min(1, 'Minimal 1 label').max(3, 'Maksimal 3 label'),
  /** Kosong = foto bawaan; yang pertama jadi sampul. */
  gallery: z.array(z.string().max(500)).max(6, 'Maksimal 6 foto'),
  featured: z.boolean(),
  hidden: z.boolean(),
  /** null = ikuti harga total Tokopedia. */
  priceOverrideIdr: price,
  /** null = otomatis dari spesifikasi. */
  useCases: z.array(z.enum(USE_CASES)).min(1, 'Pilih minimal 1 jenis PC').max(USE_CASES.length).nullable(),
});
export type PackageFields = z.infer<typeof packageInputSchema>;

/** "150.000" menjadi 150000; kosong menjadi null; selain itu NaN agar ditolak. */
export function parsePrice(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  return /^(\d+|\d{1,3}(\.\d{3})+)$/.test(trimmed) ? Number(trimmed.replace(/\./g, '')) : Number.NaN;
}
