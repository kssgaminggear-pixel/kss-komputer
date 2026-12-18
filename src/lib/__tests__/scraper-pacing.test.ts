import { describe, expect, it } from 'vitest';
import { between, createPacer, isRateLimitMessage, loadGap, reloadGap } from '../../../tools/tokopedia-scraper/lib/pacing.mjs';

describe('laju scraper', () => {
  it('jeda berada dalam rentang yang ditetapkan', () => {
    expect(loadGap(() => 0)).toBe(8000);
    expect(loadGap(() => 0.999999)).toBeLessThanOrEqual(14000);
    expect(reloadGap(() => 0)).toBe(20000);
    expect(between(180000, 300000, () => 0.5)).toBeGreaterThanOrEqual(180000);
  });

  it('3 gagal beruntun memicu jeda dingin, lalu 2 gagal lagi menghentikan run', () => {
    const pacer = createPacer(() => 0);
    expect(pacer.afterLoad(false).action).toBe('continue');
    expect(pacer.afterLoad(false).action).toBe('continue');
    expect(pacer.afterLoad(false)).toEqual({ action: 'cooldown', waitMs: 180000 });
    expect(pacer.afterLoad(false).action).toBe('continue');
    expect(pacer.afterLoad(false).action).toBe('stop');
  });

  it('keberhasilan mengulang hitungan', () => {
    const pacer = createPacer(() => 0);
    pacer.afterLoad(false);
    pacer.afterLoad(false);
    expect(pacer.afterLoad(true).action).toBe('continue');
    expect(pacer.afterLoad(false).action).toBe('continue');
    expect(pacer.afterLoad(false).action).toBe('continue');
  });

  it('galat pembatasan laju dikenali', () => {
    expect(isRateLimitMessage('Too many requests')).toBe(true);
    expect(isRateLimitMessage('rate limit exceeded')).toBe(true);
    expect(isRateLimitMessage('produk tidak ditemukan')).toBe(false);
  });
});
