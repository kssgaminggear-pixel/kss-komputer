/**
 * Perapian nama untuk tampilan saja. Data sinkron dan slug tidak diubah.
 * Sengaja hati-hati: kata yang memuat angka (kode model) dan singkatan tidak disentuh.
 */
const ACRONYMS: Record<string, string> = Object.fromEntries(
  [
    'AMOLED', 'ARGB', 'DIMM', 'EATX', 'HDCP', 'HDMI', 'HDTV', 'MATX', 'MITX', 'OLED', 'QLED', 'RDIMM', 'SATA',
    'SODIMM', 'UDIMM', 'UWQHD', 'VESA', 'WOLED', 'WQHD', 'WQXGA', 'WUXGA',
  ].map((word) => [word, word])
);
const SPELLINGS: Record<string, string> = { NVME: 'NVMe', WIFI: 'WiFi', ASROCK: 'ASRock' };

/** Kapitalisasi diubah hanya bila sebagian besar huruf di nama itu kapital. */
function mostlyUppercase(text: string): boolean {
  const letters = text.replace(/[^A-Za-z]/g, '');
  return letters.length > 8 && letters.replace(/[^A-Z]/g, '').length / letters.length > 0.7;
}

function calmWord(token: string): string {
  if (/\d/.test(token)) return token;
  // Kata sampai tiga huruf dibiarkan: kebanyakan singkatan (PC, RGB, SSD, MSI).
  return token.replace(/[A-Z]{4,}/g, (word) => ACRONYMS[word] ?? SPELLINGS[word] ?? word[0] + word.slice(1).toLowerCase());
}

const calmText = (text: string) => text.split(' ').map((token) => (token === 'DAN' ? 'dan' : calmWord(token))).join(' ');

/** Nama etalase pendek, jadi setiap kata serba kapital dirapikan tanpa melihat porsinya. */
export function toDisplayShelf(name: string): string {
  return calmText(name);
}

export function toDisplayName(name: string): string {
  const clean = name.replace(/^\s*(\[\s*(baru|new)\s*\]\s*)+/i, '').trim();
  return mostlyUppercase(clean) ? calmText(clean) : clean;
}

/** Listing wadah penawaran rakitan, bukan barang eceran; tidak ditampilkan sebagai produk terlaris. */
export function isQuoteListing(name: string): boolean {
  return /penawaran|#\s*spec\b|\bspec\s*#/i.test(name);
}
