import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import { packageInputSchema, specRowSchema } from '@/lib/catalog/admin-input';
import { mentionsPrice } from '@/lib/catalog/spec-fields';
import { openPglite } from '@/lib/data/drivers/pglite';
import { createDrizzleRepos } from '@/lib/data/repos/drizzle';
import type { Actor, Repos } from '@/lib/data/repos/types';
import { sanitizeSpecRows } from '@/lib/sanitizer';
import { getPublicPrebuilts } from '@/lib/server-catalog';

const admin: Actor = { kind: 'admin', id: 'admin-b7' };
let repos: Repos;
let handle: Awaited<ReturnType<typeof openPglite>>;

beforeAll(async () => {
  handle = await openPglite();
  repos = createDrizzleRepos(handle.db);
}, 60_000);

afterAll(() => handle.close());

const fields = (pkg: ReturnType<typeof getPublicPrebuilts>[number]) => ({
  title: pkg.name,
  description: pkg.description,
  highlights: pkg.highlights,
  gallery: [],
  featured: false,
  hidden: false,
  priceOverrideIdr: null,
  useCases: null,
  specs: pkg.specs,
});

describe('spesifikasi paket: validasi', () => {
  it('isi bawaan semua paket lolos validasi', () => {
    for (const pkg of getPublicPrebuilts()) {
      expect(packageInputSchema.safeParse(fields(pkg)).success, pkg.slug).toBe(true);
    }
  });

  it('menolak harga, jenis dobel, dan daftar kosong', () => {
    const [pkg] = getPublicPrebuilts();
    const row = { category: 'cpu', label: 'Prosesor', name: 'Core i5-4590' };
    expect(specRowSchema.safeParse(row).success).toBe(true);
    expect(specRowSchema.safeParse({ ...row, name: 'Core i5-4590 Rp 850.000' }).success).toBe(false);
    expect(specRowSchema.safeParse({ ...row, name: 'Core i5-4590 harga 850rb' }).success).toBe(false);
    expect(specRowSchema.safeParse({ ...row, category: 'monitor' }).success).toBe(false);
    expect(packageInputSchema.safeParse({ ...fields(pkg), specs: [row, row] }).success).toBe(false);
    expect(packageInputSchema.safeParse({ ...fields(pkg), specs: [] }).success).toBe(false);
  });

  it('spesifikasi teknis biasa tidak dianggap harga', () => {
    for (const text of ['16GB (8x2) PC12800 1600MHz', 'Core i5-4590 (cache 6MB, hingga 3,7GHz)', 'Ruix Titan 600W 80+ Efficiency']) {
      expect(mentionsPrice(text), text).toBe(false);
    }
    expect(mentionsPrice('Rp850.000')).toBe(true);
    expect(mentionsPrice('1.250.000')).toBe(true);
  });
});

describe('spesifikasi paket: simpan dan tayang', () => {
  it('tanpa timpaan, isi sama dengan berkas', async () => {
    expect(await repos.packages.listPublic()).toEqual(getPublicPrebuilts());
  });

  it('timpaan spesifikasi tampil di publik dan tercatat di audit', async () => {
    const [pkg] = getPublicPrebuilts();
    const specs = pkg.specs.map((row) => (row.category === 'ram' ? { ...row, name: '32GB (16x2) DDR4' } : row));
    await repos.packages.upsertOverlay({ slug: pkg.slug, specs }, admin);
    const found = await repos.packages.getPublic(pkg.slug);
    expect(found?.specs.find((row) => row.category === 'ram')?.name).toBe('32GB (16x2) DDR4');
    expect(found?.totalBundlePrice).toBe(pkg.totalBundlePrice);
    const [entry] = (await repos.audit.list({ entity: 'package' })).items;
    expect(entry).toMatchObject({ entityId: pkg.slug, action: 'package.overlay' });

    await repos.packages.upsertOverlay({ slug: pkg.slug, specs: null }, admin);
    expect((await repos.packages.getPublic(pkg.slug))?.specs).toEqual(pkg.specs);
  });

  it('repo menolak baris yang memuat harga', async () => {
    const [pkg] = getPublicPrebuilts();
    const specs = [{ category: 'cpu' as const, label: 'Prosesor', name: 'Core i5 Rp 850.000' }];
    await expect(repos.packages.upsertOverlay({ slug: pkg.slug, specs }, admin)).rejects.toThrow();
  });
});

describe('jenis PC paket', () => {
  it('otomatis dari spesifikasi, timpaan admin menang, null kembali otomatis', async () => {
    const [pkg] = getPublicPrebuilts();
    const auto = (await repos.packages.getPublic(pkg.slug))?.useCases;
    expect(auto).toEqual(pkg.useCases);
    expect(auto?.length).toBeGreaterThan(0);

    await repos.packages.upsertOverlay({ slug: pkg.slug, useCases: ['office'] }, admin);
    expect((await repos.packages.getPublic(pkg.slug))?.useCases).toEqual(['office']);
    const entry = (await repos.packages.listAdmin()).find((row) => row.base.slug === pkg.slug);
    expect(entry).toMatchObject({ useCases: ['office'], useCaseSource: 'admin' });

    await repos.packages.upsertOverlay({ slug: pkg.slug, useCases: null }, admin);
    expect((await repos.packages.getPublic(pkg.slug))?.useCases).toEqual(auto);
  });

  it('menolak jenis kosong atau tidak dikenal', async () => {
    const [pkg] = getPublicPrebuilts();
    await expect(repos.packages.upsertOverlay({ slug: pkg.slug, useCases: [] }, admin)).rejects.toThrow();
    await expect(repos.packages.upsertOverlay({ slug: pkg.slug, useCases: ['x' as never] }, admin)).rejects.toThrow();
  });
});

describe('DTO publik paket tanpa harga part', () => {
  it('baris spesifikasi hanya membawa kategori, label, dan nama', () => {
    for (const pkg of getPublicPrebuilts()) {
      for (const row of pkg.specs) expect(Object.keys(row).sort()).toEqual(['category', 'label', 'name']);
    }
  });

  it('field tak dikenal di data tersimpan (mis. harga) dibuang saat tayang', async () => {
    const [pkg] = getPublicPrebuilts();
    await handle.db.execute(
      sql`insert into package_overlays (slug, specs) values (${pkg.slug}, ${JSON.stringify([
        { category: 'cpu', label: 'Prosesor', name: 'Core i5-4590', price: 850000, costPrice: 700000 },
      ])}::jsonb) on conflict (slug) do update set specs = excluded.specs`
    );
    const found = await repos.packages.getPublic(pkg.slug);
    expect(found?.specs).toEqual([{ category: 'cpu', label: 'Prosesor', name: 'Core i5-4590' }]);
    const json = JSON.stringify(found);
    expect(json).not.toMatch(/costPrice|sellPrice|retailPrice|"price"|850000|700000/);
    expect(sanitizeSpecRows([{ category: 'cpu', label: 'a', name: 5 }])).toBeNull();
    expect(sanitizeSpecRows([])).toBeNull();
  });

  it('satu-satunya angka harga di DTO paket adalah total paket', async () => {
    for (const pkg of await repos.packages.listPublic()) {
      const priceKeys = Object.keys(pkg).filter((key) => /price|harga|cost/i.test(key));
      expect(priceKeys).toEqual(['totalBundlePrice']);
    }
  });
});
