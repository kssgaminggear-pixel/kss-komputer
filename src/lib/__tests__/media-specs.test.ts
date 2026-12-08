import { describe, expect, it } from 'vitest';
import { fitsSpec, MEDIA_SPECS, slotSpec, specLabel } from '@/lib/media/specs';
import { SLOT_IDS } from '@/lib/media/slots';

describe('ukuran ideal gambar admin', () => {
  it('label menampilkan piksel dan rasio', () => {
    expect(specLabel(MEDIA_SPECS.banner)).toBe('2400 × 1200 px (2:1)');
  });

  it('rasio dianggap pas dalam toleransi 5%', () => {
    expect(fitsSpec(MEDIA_SPECS.heroDesktop, 2752, 1536)).toBe(true);
    expect(fitsSpec(MEDIA_SPECS.service, 1200, 896)).toBe(true);
    expect(fitsSpec(MEDIA_SPECS.heroDesktop, 768, 1376)).toBe(false);
    expect(fitsSpec(MEDIA_SPECS.service)).toBeNull();
  });

  it('ukuran ideal sesuai rasionya dan tidak melebihi batas unggah', () => {
    for (const spec of Object.values(MEDIA_SPECS)) {
      expect(fitsSpec(spec, spec.width, spec.height)).toBe(true);
      expect(Math.max(spec.width, spec.height)).toBeLessThanOrEqual(2560);
    }
  });

  it('setiap slot punya ukuran ideal', () => {
    for (const id of SLOT_IDS) expect(slotSpec(id).width).toBeGreaterThan(0);
    expect(slotSpec('home.hero.rakit')).toBe(MEDIA_SPECS.heroDesktop);
  });
});
