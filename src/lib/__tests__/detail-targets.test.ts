import { describe, expect, it } from 'vitest';
import { detailOutcome, pickDetailTargets, samePage } from '../../../scripts/sync/lib/detail-targets.mjs';

const NOW = Date.parse('2026-12-28T04:00:00Z');
const HOURS = 36e5;

type P = { id: string; status: string; rating: number; sold: number; description: string; tokopediaUrl: string };
const product = (id: string, over: Partial<P> = {}): P => ({
  id, status: 'active', rating: 4.9, sold: 10, description: '', tokopediaUrl: `https://www.tokopedia.com/ksskomputer/${id}`, ...over,
});

describe('pemilihan halaman deskripsi', () => {
  it('paket terjual sedikit mengalahkan ratusan produk laris yang kosong', () => {
    const many = Array.from({ length: 300 }, (_, i) => product(`p${i}`, { sold: 500 - i }));
    const pkg = product('gold', { sold: 1 });
    const picked = pickDetailTargets([...many, pkg], {}, ['gold'], 10, NOW);
    expect(picked).toHaveLength(10);
    expect(picked[0].id).toBe('gold');
  });

  it('paket yang tidak laku (bukan isShown) tetap ikut selama aktif', () => {
    const pkg = product('plat', { rating: 0, sold: 0 });
    expect(pickDetailTargets([pkg], {}, ['plat'], 10, NOW).map((p) => p.id)).toEqual(['plat']);
    expect(pickDetailTargets([{ ...pkg, status: 'hidden' }], {}, ['plat'], 10, NOW)).toEqual([]);
  });

  it('paling banyak 5 slot untuk paket', () => {
    const pkgs = Array.from({ length: 8 }, (_, i) => product(`k${i}`));
    const others = Array.from({ length: 20 }, (_, i) => product(`o${i}`, { sold: 100 - i }));
    const picked = pickDetailTargets([...pkgs, ...others], {}, pkgs.map((p) => p.id), 10, NOW);
    expect(picked.filter((p) => p.id.startsWith('k'))).toHaveLength(5);
    expect(picked).toHaveLength(10);
  });

  it('paket yang baru diperiksa tidak diulang, yang berumur lebih dari 7 hari diulang', () => {
    const fresh = product('a', { description: 'teks' });
    const stale = product('b', { description: 'teks' });
    const checked = { a: new Date(NOW - 2 * HOURS).toISOString(), b: new Date(NOW - 8 * 24 * HOURS).toISOString() };
    const picked = pickDetailTargets([fresh, stale], checked, ['a', 'b'], 10, NOW).map((p) => p.id);
    expect(picked[0]).toBe('b');
  });

  it('paket tanpa deskripsi yang baru dicoba tidak langsung diulang (20 jam)', () => {
    const pkg = product('c', { rating: 0, sold: 0 });
    expect(pickDetailTargets([pkg], { c: new Date(NOW - 5 * HOURS).toISOString() }, ['c'], 10, NOW)).toEqual([]);
    expect(pickDetailTargets([pkg], { c: new Date(NOW - 21 * HOURS).toISOString() }, ['c'], 10, NOW)).toHaveLength(1);
  });

  it('batas 0 menghasilkan daftar kosong', () => {
    expect(pickDetailTargets([product('x')], {}, ['x'], 0, NOW)).toEqual([]);
  });
});

describe('halaman yang terbuka', () => {
  it('mengabaikan query dan garis miring akhir', () => {
    expect(samePage('https://www.tokopedia.com/ksskomputer/pc-a/?src=x', 'https://www.tokopedia.com/ksskomputer/pc-a')).toBe(true);
  });
  it('menolak produk lain dan alamat rusak', () => {
    expect(samePage('https://www.tokopedia.com/ksskomputer/pc-b', 'https://www.tokopedia.com/ksskomputer/pc-a')).toBe(false);
    expect(samePage('about:blank', 'https://www.tokopedia.com/ksskomputer/pc-a')).toBe(false);
  });
});

describe('arti kode keluar collect-details', () => {
  it('0 lanjut tanpa peringatan', () => {
    expect(detailOutcome(0)).toMatchObject({ stop: null, skipImages: false, warn: null });
  });
  it('2 menghentikan permintaan hari ini tetapi tidak membatalkan sinkron harga', () => {
    expect(detailOutcome(2)).toMatchObject({ stop: 'blocked', skipImages: true });
  });
  it('5 hanya memberi peringatan struktur berubah', () => {
    const r = detailOutcome(5);
    expect(r.stop).toBeNull();
    expect(r.warn).toContain('struktur');
  });
  it('gagal lain (1, null) lanjut dengan catatan', () => {
    expect(detailOutcome(1).warn).toContain('exit 1');
    expect(detailOutcome(null).stop).toBeNull();
  });
});
