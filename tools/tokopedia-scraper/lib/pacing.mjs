// Laju dan kesabaran scraper. Hanya memperlambat dan mencoba ulang wajar; bukan penyamaran.
// 403/429/captcha tetap menghentikan run di collect-store.mjs.

export const between = (min, max, rnd = Math.random) => min + Math.floor(rnd() * (max - min + 1));

/** Jeda antar-muat halaman: 8-14 detik. */
export const loadGap = (rnd = Math.random) => between(8000, 14000, rnd);
/** Jeda dasar sebelum memuat ulang halaman kosong: 20-40 detik (dikali urutan percobaan). */
export const reloadGap = (rnd = Math.random) => between(20000, 40000, rnd);
/** Jeda dingin setelah beberapa kegagalan beruntun: 180-300 detik. */
export const coolDown = (rnd = Math.random) => between(180000, 300000, rnd);

/** Galat GraphQL yang menandakan pembatasan laju diperlakukan seperti 429. */
export const isRateLimitMessage = (text) => /too many|rate.?limit|throttl/i.test(String(text ?? ''));

/**
 * Menilai hasil tiap muat. 3 gagal beruntun -> jeda dingin; setelah jeda dingin,
 * 2 gagal beruntun lagi -> berhenti sebagai dugaan pembatasan laju.
 */
export function createPacer(rnd = Math.random) {
  let fails = 0;
  let cooled = false;
  return {
    afterLoad(ok) {
      if (ok) {
        fails = 0;
        cooled = false;
        return { action: 'continue', waitMs: 0 };
      }
      fails += 1;
      if (cooled && fails >= 2) return { action: 'stop', waitMs: 0 };
      if (!cooled && fails >= 3) {
        cooled = true;
        fails = 0;
        return { action: 'cooldown', waitMs: coolDown(rnd) };
      }
      return { action: 'continue', waitMs: 0 };
    },
  };
}
