import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { packageInputSchema, parsePrice } from '@/lib/catalog/admin-input';
import { DEFAULT_CONTACT, hoursParts, streetOf, waUrl, whatsappDisplay } from '@/lib/contact';
import { CONTENT_SCHEMAS } from '@/lib/content/schemas';
import { HOME_SECTION_IDS } from '@/lib/content/types';
import { openPglite } from '@/lib/data/drivers/pglite';
import { createDrizzleRepos } from '@/lib/data/repos/drizzle';
import { createStaticRepos } from '@/lib/data/repos/static';
import type { Actor, Repos } from '@/lib/data/repos/types';
import { STORE_STREET } from '@/lib/constants';
import { DEFAULT_WHATSAPP_DISPLAY, DEFAULT_WHATSAPP_PHONE } from '@/lib/format';
import { organizationSchema } from '@/lib/seo';
import { getPublicPrebuilts, getPublicServices } from '@/lib/server-catalog';

const admin: Actor = { kind: 'admin', id: 'admin-b3' };
const off = createStaticRepos();
let repos: Repos;
let handle: Awaited<ReturnType<typeof openPglite>>;

beforeAll(async () => {
  handle = await openPglite();
  repos = createDrizzleRepos(handle.db);
}, 60_000);

afterAll(() => handle.close());

describe('nilai awal sama dengan situs sebelum B3', () => {
  it('kontak menghasilkan teks yang sama', () => {
    expect(whatsappDisplay(DEFAULT_WHATSAPP_PHONE)).toBe(DEFAULT_WHATSAPP_DISPLAY);
    expect(waUrl(DEFAULT_CONTACT)).toBe(`https://wa.me/${DEFAULT_WHATSAPP_PHONE}`);
    expect(streetOf(DEFAULT_CONTACT)).toBe(STORE_STREET);
    expect(hoursParts(DEFAULT_CONTACT)).toEqual({ days: 'Senin - Sabtu', time: '09:00 - 18:00 WIB' });
    expect(organizationSchema()).toHaveProperty('openingHoursSpecification');
    expect(organizationSchema({ ...DEFAULT_CONTACT, hours: 'Setiap hari' })).not.toHaveProperty('openingHoursSpecification');
  });

  it('semua seksi beranda tampil sesuai urutan lama', async () => {
    const { sections } = await off.content.get('home.layout');
    expect(sections).toEqual(HOME_SECTION_IDS.map((id) => ({ id, visible: true })));
  });

  it('judul bawaan sama dengan yang tertulis di komponen lama', async () => {
    expect(await off.content.get('site.copy')).toMatchObject({
      'home.services.title': 'Dikerjakan di meja teknisi',
      'home.services.sub': '',
      'home.packages.title': 'Sudah dirakit, tinggal pilih',
      'toko.title': 'Toko KSS Komputer',
      'paket.title': 'PC rakitan siap pakai',
    });
  });

  it('daftar admin mode off bisa dibaca dari berkas', async () => {
    expect((await off.services.listAdmin()).map((row) => row.slug)).toEqual(getPublicServices().map((row) => row.slug));
    expect((await off.packages.listAdmin()).map((row) => row.base)).toEqual(getPublicPrebuilts());
  });
});

describe('susunan beranda', () => {
  it('urutan bisa diubah, tetapi hero tetap di depan dan tampil', async () => {
    const { sections } = await off.content.get('home.layout');
    const [hero, trust, services, ...rest] = sections;
    const swapped = { sections: [hero, services, { ...trust, visible: false }, ...rest] };
    await repos.content.saveDraft('home.layout', swapped, admin);
    await repos.content.publish('home.layout', admin);
    expect(await repos.content.get('home.layout')).toEqual(swapped);

    const schema = CONTENT_SCHEMAS['home.layout'];
    expect(schema.safeParse({ sections: [services, hero] }).success).toBe(false);
    expect(schema.safeParse({ sections: [{ ...hero, visible: false }] }).success).toBe(false);
  });
});

describe('harga katalog', () => {
  it('membaca isian harga; kosong berarti tanya harga', () => {
    expect(parsePrice('')).toBeNull();
    expect(parsePrice('150.000')).toBe(150000);
    expect(parsePrice('150000')).toBe(150000);
    expect(parsePrice('150,5')).toBeNaN();
    const fields = { title: 'a', description: 'b', highlights: ['c'], gallery: [], featured: false, hidden: false };
    expect(packageInputSchema.safeParse({ ...fields, priceOverrideIdr: Number.NaN }).success).toBe(false);
  });

  it('harga manual paket tercatat di audit dan urutan paket berlaku', async () => {
    const [first, second] = getPublicPrebuilts();
    await repos.packages.upsertOverlay({ slug: first.slug, priceOverrideIdr: 4321000 }, admin);
    const [entry] = (await repos.audit.list({ entity: 'package' })).items;
    expect(entry).toMatchObject({ actorId: admin.id, entityId: first.slug, after: { priceOverrideIdr: 4321000 } });

    await repos.packages.reorder([second.slug, first.slug], admin);
    const listed = await repos.packages.listPublic();
    expect(listed.slice(0, 2).map((pkg) => pkg.slug)).toEqual([second.slug, first.slug]);
    // Mengurutkan tidak boleh menghapus timpaan lain.
    expect(listed[1].totalBundlePrice).toBe(4321000);
    await expect(repos.packages.reorder(['tidak-ada'], admin)).rejects.toThrow();
  });
});
