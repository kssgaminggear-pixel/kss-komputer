/**
 * Aturan jumlah dan susunan kartu hasil agar setiap baris selalu penuh (tanpa ruang kosong).
 * Jumlah yang diizinkan: 1, 2, 3, 4, atau 6.
 */
export type CardCount = 0 | 1 | 2 | 3 | 4 | 6;

export function balance(n: number): CardCount {
  if (n <= 0) return 0;
  if (n >= 6) return 6;
  return (n === 5 ? 4 : n) as CardCount;
}

/** Kelas grid mobile-first untuk jumlah kartu yang sudah diseimbangkan. */
export function gridClass(n: CardCount): string {
  switch (n) {
    case 1:
      return 'grid grid-cols-1';
    case 2:
      return 'grid grid-cols-2 gap-3 sm:gap-4 lg:gap-6';
    case 3:
      return 'grid grid-cols-1 gap-4 md:grid-cols-3 lg:gap-6';
    case 4:
      return 'grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-6';
    case 6:
      return 'grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-6';
    default:
      return 'grid';
  }
}

/** 4 dan 6 kartu memakai kartu kompak (foto persegi); lainnya kartu lebar. */
export const isCompact = (n: CardCount) => n === 4 || n === 6;

/**
 * Susunan "Semua paket": kartu pertama melebar 2 kolom bila jumlah ganjil agar baris md (2 kolom)
 * dan lg (3 atau 4 kolom) selalu penuh tanpa kartu yatim.
 */
export function allGridLayout(n: number): { spanFirst: boolean; lgCols: 3 | 4 | 5 } {
  const spanFirst = n % 2 === 1;
  const slots = n + (spanFirst ? 1 : 0);
  const lgCols = ([4, 3, 5] as const).find((c) => slots % c === 0) ?? 4;
  return { spanFirst, lgCols };
}
