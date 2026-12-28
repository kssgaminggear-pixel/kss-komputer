import { describe, expect, it } from 'vitest';
import { diffCatalog as diffUntyped } from '../../../scripts/sync/lib/diff.mjs';
import { cleanDescription, isFaithful } from '../../../scripts/sync/lib/describe.mjs';

type Row = Record<string, unknown> & { id: string };
type Product = { id: string; slug: string; status: string; missingRuns: number };
type DiffResult = { aborted?: string; products: Product[]; etalase: object[]; flags: string[] };
const diffCatalog = diffUntyped as unknown as (products: Product[], etalase: object[], source: object, meta?: object) => DiffResult;

const row = (id: number, price = 100_000): Row => ({
  id: String(1_000_000 + id),
  name: `Produk ${id}`,
  url: `https://www.tokopedia.com/ksskomputer/produk-${id}`,
  price,
  originalPrice: null,
  rating: 5,
  soldLabel: '3 terjual',
  soldOut: false,
  image: '',
  etalaseIds: ['1'],
});
const snapshot = (products: Row[], day = 1) => ({
  fetchedAt: `2026-01-0${day}T00:00:00.000Z`,
  failures: [] as string[],
  etalase: [{ id: '1', name: 'Kabel', position: 0 }],
  products,
});
const rows = Array.from({ length: 10 }, (_, i) => row(i));
const first = diffCatalog([], [], snapshot(rows));
const run = (products: Row[], from = first, day = 2) => diffCatalog(from.products, from.etalase, snapshot(products, day));
const find = (result: typeof first, id: number) => result.products.find((p) => p.id === String(1_000_000 + id))!;

describe('diff sinkron katalog', () => {
  it('URL toko yang tidak lazim ditolak sebagai baris, bukan membuat validator membatalkan run', () => {
    const odd = { ...row(99), url: 'https://www.tokopedia.com/ksskomputer/Produk_Aneh?x=1' };
    const result = run([...rows, odd]);
    expect(result.aborted).toBeUndefined();
    expect(result.products.some((p) => p.id === odd.id)).toBe(false);
  });

  it('tanpa perubahan tidak menandai apa pun dan syncedAt tidak maju', () => {
    const next = run(rows);
    expect(next.flags).toEqual([]);
    expect(next.products).toEqual(first.products);
  });

  it('produk hilang tetap tampil di run pertama, disembunyikan di run kedua, lalu kembali dengan slug sama', () => {
    const one = run(rows.slice(1));
    expect(find(one, 0)).toMatchObject({ status: 'active', missingRuns: 1 });
    const two = run(rows.slice(1), one, 3);
    expect(find(two, 0)).toMatchObject({ status: 'hidden', missingRuns: 2 });
    const back = run(rows, two, 4);
    expect(find(back, 0)).toMatchObject({ status: 'active', missingRuns: 0, slug: find(first, 0).slug });
  });

  it('memakai harga normal, jadi perubahan diskon tidak mengubah harga', () => {
    const discounted = (price: number) => ({ ...row(0, price), originalPrice: 120_000 });
    const before = diffCatalog([], [], snapshot([discounted(110_000), ...rows.slice(1)]));
    const after = run([discounted(105_000), ...rows.slice(1)], before);
    expect(find(after, 0)).toMatchObject({ priceIdr: 120_000 });
    expect(find(after, 0)).not.toHaveProperty('originalPriceIdr');
    expect(after.products).toEqual(before.products);
  });

  it('nama berubah tidak mengubah slug', () => {
    const renamed = [{ ...rows[0], name: 'Nama baru' }, ...rows.slice(1)];
    expect(find(run(renamed), 0).slug).toBe(find(first, 0).slug);
  });

  it('lonjakan harga satu produk mengikuti Tokopedia tanpa menahan sinkron', () => {
    const next = run([row(0, 250_000), ...rows.slice(1)]);
    expect(next.flags).toEqual([]);
    expect(find(next, 0)).toMatchObject({ priceIdr: 250_000 });
  });

  it('lebih dari 20% hilang: perlu tinjauan dan hitungan takedown tidak naik', () => {
    const next = run(rows.slice(3));
    expect(next.flags.length).toBeGreaterThan(0);
    expect(find(next, 0)).toMatchObject({ status: 'active', missingRuns: 0 });
  });

  it('membatalkan snapshot kosong, tidak lengkap, atau banyak baris rusak', () => {
    expect(run([]).aborted).toBeTruthy();
    expect(diffCatalog(first.products, first.etalase, { ...snapshot(rows), failures: ['x'] }).aborted).toBeTruthy();
    expect(run(rows.map((r, i) => (i < 3 ? { ...r, price: null } : r))).aborted).toBeTruthy();
  });
});

describe('pembersihan deskripsi', () => {
  const raw = 'Spesifikasi:\n• RAM 16GB 🔥\nHarga Rp 5.000.000\nHubungi admin dulu ya\nWA 0812-3456-7890\ncek https://contoh.com/x #promo\nGaransi 1 tahun';

  it('membuang emoji, harga, nomor telepon, tautan, dan ajakan chat', () => {
    const text = cleanDescription(raw);
    expect(text).toContain('- RAM 16GB');
    expect(text).toContain('Garansi 1 tahun');
    expect(text).not.toMatch(/Rp|0812|https|#promo|Hubungi|🔥/);
  });

  it('menolak keluaran model yang menambah angka atau fakta', () => {
    const source = 'Spesifikasi:\n- RAM 16GB\nGaransi 1 tahun resmi';
    expect(isFaithful('Spesifikasi:\n- RAM 16GB\n- Garansi 1 tahun resmi', source)).toBe(true);
    expect(isFaithful('Spesifikasi:\n- RAM 32GB\nGaransi 1 tahun resmi', source)).toBe(false);
    expect(isFaithful('Laptop premium dengan layar jernih, baterai awet, bonus tas eksklusif', source)).toBe(false);
  });

  it('etalase yang gagal dibaca memakai keanggotaan lama dan tidak menaikkan missingRuns', () => {
    const withTwo = { ...snapshot(rows), etalase: [{ id: '1', name: 'Kabel', position: 0 }, { id: '2', name: 'Monitor', position: 1 }] };
    const base = diffCatalog([], [], { ...withTwo, products: rows.map((r) => ({ ...r, etalaseIds: ['1', '2'] })) });
    // Run berikutnya: etalase 2 gagal, produk hanya terbaca di etalase 1.
    const next = diffCatalog(base.products, base.etalase, { ...withTwo, fetchedAt: '2026-01-02T00:00:00.000Z', failedEtalase: ['2'], products: rows.map((r) => ({ ...r, etalaseIds: ['1'] })) });
    expect(next.aborted).toBeUndefined();
    expect((find(next, 0) as unknown as { etalaseIds: string[] }).etalaseIds.sort()).toEqual(['1', '2']);
    expect(find(next, 0)).toMatchObject({ status: 'active', missingRuns: 0 });
    // Tanpa penanda gagal, keanggotaan etalase 2 hilang.
    const lost = diffCatalog(base.products, base.etalase, { ...withTwo, fetchedAt: '2026-01-02T00:00:00.000Z', products: rows.map((r) => ({ ...r, etalaseIds: ['1'] })) });
    expect((find(lost, 0) as unknown as { etalaseIds: string[] }).etalaseIds).toEqual(['1']);
  });

  it('membatalkan bila etalase gagal lebih dari batas', () => {
    const shelves = ['1', '2', '3', '4', '5'].map((id, position) => ({ id, name: `E${id}`, position }));
    const result = diffCatalog([], [], { ...snapshot(rows), etalase: shelves, failedEtalase: ['2', '3', '4', '5'] });
    expect(result.aborted).toMatch(/terlalu banyak etalase gagal/);
  });
  it('mode ringan memakai etalase dan keanggotaan lama, produk baru tanpa etalase', () => {
    const withTwo = { ...snapshot(rows), etalase: [{ id: '1', name: 'Kabel', position: 0 }, { id: '2', name: 'Monitor', position: 1 }] };
    const base = diffCatalog([], [], { ...withTwo, products: rows.map((r) => ({ ...r, etalaseIds: ['1', '2'] })) });
    const light = { fetchedAt: '2026-01-02T00:00:00.000Z', mode: 'light', failures: [], etalase: [], products: [...rows, row(99)].map((r) => ({ ...r, etalaseIds: [] })) };
    const next = diffCatalog(base.products, base.etalase, light);
    expect(next.aborted).toBeUndefined();
    expect(next.etalase).toHaveLength(2);
    expect((find(next, 0) as unknown as { etalaseIds: string[] }).etalaseIds.sort()).toEqual(['1', '2']);
    expect((find(next, 99) as unknown as { etalaseIds: string[] }).etalaseIds).toEqual([]);
    expect(find(next, 0)).toMatchObject({ status: 'active', missingRuns: 0 });
  });

  it('mode ringan tanpa etalase lama dibatalkan; run penuh dengan etalase gagal <= 50% terbit', () => {
    const light = { fetchedAt: '2026-01-02T00:00:00.000Z', mode: 'light', failures: [], etalase: [], products: rows };
    expect(diffCatalog([], [], light).aborted).toMatch(/tidak ada etalase/);
    const shelves = ['1', '2', '3', '4', '5', '6'].map((id, position) => ({ id, name: `E${id}`, position }));
    const full = diffCatalog([], [], { ...snapshot(rows), etalase: shelves, failedEtalase: ['2', '3', '4'] });
    expect(full.aborted).toBeUndefined();
    expect(full.flags).toEqual([]); // 3 gagal masih di batas flag
    const eight = ['1', '2', '3', '4', '5', '6', '7', '8'].map((id, position) => ({ id, name: `E${id}`, position }));
    const four = diffCatalog([], [], { ...snapshot(rows), etalase: eight, failedEtalase: ['1', '2', '3', '4'] });
    expect(four.aborted).toBeUndefined();
    expect(four.flags.join(' ')).toMatch(/4 etalase gagal/);
  });

  it('lastFullAt: run penuh lengkap memajukan, ringan membawa, basi > 10 hari diberi flag', () => {
    const full = diffCatalog([], [], snapshot(rows)) as unknown as { meta: { lastFullAt?: string } };
    expect(full.meta.lastFullAt).toBe('2026-01-01T00:00:00.000Z');
    const oldMeta = { lastFullAt: '2026-01-01T00:00:00.000Z' };
    const lightSnap = { fetchedAt: '2026-01-05T00:00:00.000Z', mode: 'light', failures: [], etalase: [], products: rows };
    const lightRun = diffCatalog(first.products, first.etalase, lightSnap, oldMeta) as unknown as { meta: { lastFullAt?: string }; flags: string[] };
    expect(lightRun.meta.lastFullAt).toBe(oldMeta.lastFullAt);
    expect(lightRun.flags.join(' ')).not.toMatch(/basi/);
    const stale = diffCatalog(first.products, first.etalase, { ...lightSnap, fetchedAt: '2026-01-12T00:00:00.000Z' }, oldMeta) as unknown as { flags: string[] };
    expect(stale.flags.join(' ')).toMatch(/etalase basi/);
  });});
