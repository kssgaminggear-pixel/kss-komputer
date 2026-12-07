/**
 * Baris spesifikasi paket: kategori dan label baku. Dipakai data paket, validasi admin,
 * dan formulir. Tidak ada field harga di sini (AGENTS.md 1.1).
 */
export const SPEC_CATEGORIES = [
  'cpu',
  'cooler',
  'motherboard',
  'gpu',
  'ram',
  'ssd',
  'case',
  'psu',
  'input',
  'wireless',
] as const;

export type SpecCategoryId = (typeof SPEC_CATEGORIES)[number];

export const SPEC_LABELS: Record<SpecCategoryId, string> = {
  cpu: 'Prosesor',
  cooler: 'Pendingin',
  motherboard: 'Motherboard',
  gpu: 'Kartu grafis',
  ram: 'Memori RAM',
  ssd: 'Penyimpanan',
  case: 'Casing',
  psu: 'Catu daya',
  input: 'Keyboard dan mouse',
  wireless: 'Wi-Fi dan Bluetooth',
};

/** Teks bebas di spesifikasi tidak boleh memuat nominal harga atau kata harga. */
const PRICE_IN_TEXT = /\b(?:rp|idr)\b\.?\s*\d|\bharga\b|\d{1,3}(?:\.\d{3})+(?!\d)|\b\d+\s*(?:rb|ribu|jt|juta)\b/i;

export function mentionsPrice(text: string): boolean {
  return PRICE_IN_TEXT.test(text);
}
