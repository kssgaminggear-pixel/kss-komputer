import { describe, expect, it } from 'vitest';
import { countByUseCase, recommend, type Candidate } from '../catalog/recommend';

const c = (id: string, priceIdr: number, source: 'paket' | 'toko', useCases: Candidate<string>['useCases'] = ['gaming']): Candidate<string> => ({
  item: id,
  priceIdr,
  source,
  useCases,
});

const pool = [
  c('toko-5', 5_000_000, 'toko'),
  c('toko-7', 7_500_000, 'toko'),
  c('paket-8', 8_000_000, 'paket'),
  c('toko-8', 8_000_000, 'toko'),
  c('toko-9', 9_000_000, 'toko'),
  c('toko-12', 12_000_000, 'toko'),
  c('office-3', 3_000_000, 'toko', ['office']),
];

describe('recommend', () => {
  it('memilih harga tertinggi di bawah atau sama dengan budget, paket diutamakan', () => {
    const r = recommend(pool, 'gaming', 8_000_000);
    expect(r.best?.item).toBe('paket-8');
    expect(r.under.map((e) => e.item)).toEqual(['toko-8', 'toko-7', 'toko-5']);
    expect(r.empty).toBe(false);
  });

  it('paket jauh di bawah budget tidak mengalahkan listing yang lebih pas', () => {
    const r = recommend([c('paket-3', 3_000_000, 'paket'), c('toko-7', 7_500_000, 'toko')], 'gaming', 8_000_000);
    expect(r.best?.item).toBe('toko-7');
  });

  it('sedikit di atas budget maksimal 115% dan 2 pilihan', () => {
    const r = recommend(pool, 'gaming', 8_000_000);
    expect(r.over.map((e) => e.item)).toEqual(['toko-9']);
    expect(r.over.every((e) => e.priceIdr <= 8_000_000 * 1.15)).toBe(true);
  });

  it('kosong: tampilkan yang terdekat di atas budget', () => {
    const r = recommend(pool, 'gaming', 4_000_000);
    expect(r.empty).toBe(true);
    expect(r.best).toBeNull();
    expect(r.nearest.map((e) => e.item)).toEqual(['toko-5', 'toko-7', 'paket-8']);
  });

  it('alternatives: dua pendamping dari bawah budget, dilengkapi dari atas, kosong bila kurang', () => {
    const r = recommend(pool, 'gaming', 8_000_000);
    expect(r.alternatives.map((e) => e.item)).toEqual(['toko-8', 'toko-7']);
    expect(r.alternatives).not.toContain(r.best);
    const few = recommend([c('a', 7_000_000, 'toko'), c('b', 7_500_000, 'toko'), c('o', 8_500_000, 'toko')], 'gaming', 8_000_000);
    expect(few.best?.item).toBe('b');
    expect(few.alternatives.map((e) => e.item)).toEqual(['a', 'o']);
    expect(recommend([c('a', 7_000_000, 'toko')], 'gaming', 8_000_000).alternatives).toEqual([]);
  });

  it('batas jumlah: bawah 6, atas 3, terdekat 3', () => {
    const many = Array.from({ length: 10 }, (_, i) => c('u' + i, 1_000_000 + i * 100_000, 'toko'));
    expect(recommend(many, 'gaming', 9_000_000).under.length).toBe(6);
    const above = Array.from({ length: 6 }, (_, i) => c('o' + i, 8_100_000 + i * 100_000, 'toko'));
    expect(recommend([c('x', 5_000_000, 'toko'), ...above], 'gaming', 8_000_000).over.length).toBe(3);
  });

  it('hanya jenis yang dipilih', () => {
    const r = recommend(pool, 'office', 4_000_000);
    expect(r.best?.item).toBe('office-3');
    expect(recommend(pool, 'ai', 50_000_000).empty).toBe(true);
  });

  it('countByUseCase menghitung tiap jenis', () => {
    expect(countByUseCase(pool)).toEqual({ office: 1, gaming: 6, desain: 0, ai: 0 });
  });
});
