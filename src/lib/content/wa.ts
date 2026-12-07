/** Templat pesan WhatsApp tombol publik. Murni: aman dipakai server dan klien. */
import type { WaKey, WaTemplates } from './types';

/** Placeholder yang boleh dan wajib ada di tiap pesan. */
export const WA_META: Record<WaKey, { label: string; where: string; allowed: string[]; required: string[] }> = {
  general: { label: 'Chat umum', where: 'Panel CS di semua halaman', allowed: [], required: [] },
  consult: { label: 'Konsultasi jadwal', where: 'Halaman Jasa & servis', allowed: [], required: [] },
  booking: { label: 'Booking layanan', where: 'Kartu layanan di halaman Jasa & slide hero', allowed: ['layanan'], required: ['layanan'] },
  serviceAsk: { label: 'Tanya layanan', where: 'Detail layanan, tombol Tanya teknisi', allowed: ['layanan'], required: ['layanan'] },
  productAsk: { label: 'Tanya produk', where: 'Detail produk Toko', allowed: ['produk', 'tautan'], required: ['produk'] },
  orderAsk: { label: 'Tanya pesanan', where: 'Detail pesanan di akun', allowed: ['kode'], required: ['kode'] },
  trackAsk: { label: 'Tanya status', where: 'Cek pesanan', allowed: [], required: [] },
  ticketAsk: { label: 'Tanya servis', where: 'Hasil Cek pesanan', allowed: ['kode'], required: ['kode'] },
  forgotPassword: { label: 'Lupa sandi', where: 'Halaman Lupa sandi', allowed: [], required: [] },
  quoteSend: { label: 'Kirim penawaran', where: 'Admin, tombol kirim penawaran ke pelanggan', allowed: ['nama', 'tautan', 'berlaku'], required: ['tautan'] },
};

/** Sama persis dengan teks yang dulu tertulis di tiap tombol. */
export const DEFAULT_WA: WaTemplates = {
  general: 'Halo KSS Komputer, saya ingin konsultasi dari website.',
  consult: 'Halo Teknisi KSS Komputer, saya ingin konsultasi jadwal service/rakit PC',
  booking: 'Halo KSS Komputer, saya ingin booking layanan: *{layanan}*',
  serviceAsk: 'Halo KSS Komputer, saya ingin tanya layanan: *{layanan}*',
  productAsk: 'Halo KSS Komputer, saya mau tanya produk ini:\n*{produk}*\n{tautan}',
  orderAsk: 'Halo KSS Komputer, saya mau tanya pesanan {kode}.',
  trackAsk: 'Halo KSS Komputer, saya ingin menanyakan status servis/rakitan saya.',
  ticketAsk: 'Halo KSS Komputer, saya ingin menanyakan servis dengan kode {kode}.',
  forgotPassword: 'Halo KSS Komputer, saya lupa sandi akun. Mohon kirim tautan atur sandi.',
  quoteSend: 'Halo {nama}, berikut penawaran dari KSS Komputer (berlaku sampai {berlaku}):\n{tautan}',
};

const PLACEHOLDER = /\{([a-z]+)\}/g;

/** Nama placeholder yang dipakai teks, tanpa duplikat. */
export const placeholdersOf = (template: string): string[] => [
  ...new Set([...template.matchAll(PLACEHOLDER)].map((match) => match[1])),
];

/** Mengganti `{nama}`; placeholder tanpa nilai dikosongkan agar tidak bocor ke pelanggan. */
export const fillWa = (template: string, values: Record<string, string> = {}): string =>
  template.replace(PLACEHOLDER, (_, name: string) => values[name] ?? '').trim();

/** Pesan galat untuk satu templat, atau `null` bila sah. */
export function waProblem(key: WaKey, template: string): string | null {
  const meta = WA_META[key];
  const used = placeholdersOf(template);
  const unknown = used.find((name) => !meta.allowed.includes(name));
  if (unknown) return meta.allowed.length ? `{${unknown}} tidak dikenal di pesan ini. Boleh: ${meta.allowed.map((n) => `{${n}}`).join(', ')}` : 'Pesan ini tidak memakai placeholder.';
  const missing = meta.required.find((name) => !used.includes(name));
  return missing ? `Wajib memuat {${missing}}.` : null;
}
