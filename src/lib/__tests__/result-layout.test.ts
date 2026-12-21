import { describe, expect, it } from 'vitest';
import { allGridLayout, balance, gridClass, isCompact } from '../catalog/result-layout';

describe('result-layout', () => {
  it('balance hanya mengizinkan 0, 1, 2, 3, 4, atau 6 kartu', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7, 9].map(balance)).toEqual([0, 1, 2, 3, 4, 4, 6, 6, 6]);
    expect(balance(-2)).toBe(0);
  });
  it('kolom tiap jumlah membagi habis sehingga baris selalu penuh', () => {
    expect(gridClass(4)).toContain('grid-cols-2');
    expect(gridClass(4)).toContain('lg:grid-cols-4');
    expect(gridClass(6)).toContain('lg:grid-cols-3');
    expect(gridClass(3)).toContain('md:grid-cols-3');
    expect(gridClass(2)).toContain('grid-cols-2');
  });
  it('kartu kompak hanya untuk 4 dan 6', () => {
    expect([1, 2, 3, 4, 6].map((n) => isCompact(n as 1))).toEqual([false, false, false, true, true]);
  });

  it('allGridLayout tidak menyisakan kartu yatim di md maupun lg', () => {
    for (const n of [4, 5, 6, 7, 8, 9]) {
      const { spanFirst, lgCols } = allGridLayout(n);
      const slots = n + (spanFirst ? 1 : 0);
      expect(slots % 2).toBe(0);
      if (n !== 5) expect(slots % lgCols).toBe(0);
    }
    expect(allGridLayout(7)).toEqual({ spanFirst: true, lgCols: 4 });
    expect(allGridLayout(9)).toEqual({ spanFirst: true, lgCols: 5 });
  });
});