// Memilih halaman produk yang diambil deskripsinya tiap run (jumlah muat ke Tokopedia tetap).
// Listing paket didahulukan (maks PACKAGE_SLOTS) bila deskripsinya kosong atau sudah lama,
// supaya pemeriksaan spesifikasi paket tidak menunggu antrean ratusan produk.
import { isShown } from './diff.mjs';

const HOUR = 36e5;
export const PACKAGE_SLOTS = 5;
export const PACKAGE_REFRESH_HOURS = 7 * 24;
export const PACKAGE_EMPTY_RETRY_HOURS = 20;

export function pickDetailTargets(products, checked, packageIds, limit, now = Date.now()) {
  if (!(limit > 0)) return [];
  const packages = new Set(packageIds);
  const age = (p) => (checked[p.id] ? now - Date.parse(checked[p.id]) : Infinity);
  const order = (a, b) =>
    Number(Boolean(a.description)) - Number(Boolean(b.description)) ||
    (checked[a.id] || '').localeCompare(checked[b.id] || '') ||
    b.sold - a.sold;
  const due = products
    .filter((p) => packages.has(p.id) && p.status === 'active' && age(p) >= (p.description ? PACKAGE_REFRESH_HOURS : PACKAGE_EMPTY_RETRY_HOURS) * HOUR)
    .sort(order)
    .slice(0, Math.min(PACKAGE_SLOTS, limit));
  const taken = new Set(due.map((p) => p.id));
  const rest = products.filter((p) => isShown(p) && !taken.has(p.id)).sort(order);
  return [...due, ...rest].slice(0, limit);
}

/** Pencocokan alamat halaman yang terbuka dengan target: query dan garis miring akhir diabaikan. */
export function samePage(openedUrl, targetUrl) {
  const at = (u) => {
    try {
      return new URL(u).pathname.replace(/\/+$/, '');
    } catch {
      return null;
    }
  };
  const a = at(openedUrl);
  return a !== null && a === at(targetUrl);
}

/** Arti kode keluar collect-details: lanjut, berhenti hari ini, atau beri peringatan. */
export function detailOutcome(status) {
  if (status === 2) return { stop: 'blocked', skipImages: true, warn: 'Tokopedia memblokir permintaan saat mengambil deskripsi; harga tetap diterbitkan, permintaan lain hari ini dihentikan' };
  if (status === 5) return { stop: null, skipImages: false, warn: 'deskripsi tidak terbaca di 5 halaman pertama; struktur halaman produk kemungkinan berubah' };
  if (status === 0) return { stop: null, skipImages: false, warn: null };
  return { stop: null, skipImages: false, warn: `pengambilan deskripsi gagal (exit ${status}); sinkron harga tetap dilanjutkan` };
}
