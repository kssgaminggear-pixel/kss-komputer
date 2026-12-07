/**
 * Aturan penawaran yang murni (tanpa server/DB): status efektif, batas daftar komponen,
 * dan penolakan teks yang tampak seperti harga satuan part (AGENTS.md §1.1).
 */
import type { QuoteItem, QuoteStatus } from '@/lib/data/repos/types';

export const MAX_COMPONENTS = 30;
export const MAX_COMPONENT_LENGTH = 120;
export const MAX_QUOTE_ITEMS = 20;

/** Status yang boleh dibuka dan diputuskan pelanggan. */
export const OPEN_STATUSES: QuoteStatus[] = ['sent', 'viewed'];

/** Terkirim/dilihat yang lewat masa berlaku menjadi `expired`; draft tidak kedaluwarsa. */
export function effectiveQuoteStatus(status: QuoteStatus, validUntil: Date, now = new Date()): QuoteStatus {
  return OPEN_STATUSES.includes(status) && validUntil.getTime() <= now.getTime() ? 'expired' : status;
}

/** Pola teks yang menandakan nominal: "Rp 1.500", "1.500.000", "500rb", "1,5jt", "700k", "harga". */
const PRICE_TEXT: RegExp[] = [
  /\brp\.?\s*\d/i,
  /\bidr\s*\d/i,
  /\d{1,3}(?:[.,]\d{3})+(?!\d)(?!\s*(?:mhz|ghz|gb|mb|tb|w|rpm|hz|mah|mt\/s))/i,
  /\d+(?:[.,]\d+)?\s*(?:rb|ribu|jt|juta)\b/i,
  /\b\d{2,}\s*k\b/i,
  /@\s*\d/,
  /\bharga\b/i,
];

export const looksLikePrice = (text: string): boolean => PRICE_TEXT.some((pattern) => pattern.test(text));

export const PART_PRICE_MESSAGE =
  'Daftar komponen tidak boleh memuat harga. Tulis nama dan spesifikasi saja; harga hanya total rakitan.';

/** Merapikan dan memeriksa daftar komponen rakitan custom. Melempar `Error` berpesan bila tidak sah. */
export function cleanComponents(lines: readonly string[]): string[] {
  const clean = lines.map((line) => line.trim().replace(/\s+/g, ' ')).filter(Boolean);
  if (clean.length === 0) throw new Error('Isi daftar komponen rakitan.');
  if (clean.length > MAX_COMPONENTS) throw new Error(`Maksimal ${MAX_COMPONENTS} komponen.`);
  for (const line of clean) {
    if (line.length > MAX_COMPONENT_LENGTH) throw new Error(`Satu komponen maksimal ${MAX_COMPONENT_LENGTH} karakter.`);
    if (looksLikePrice(line)) throw new Error(PART_PRICE_MESSAGE);
  }
  return clean;
}

export const isCustomBuild = (item: Pick<QuoteItem, 'kind' | 'refId' | 'components'>): boolean =>
  item.kind === 'paket' && !item.refId && Boolean(item.components?.length);
