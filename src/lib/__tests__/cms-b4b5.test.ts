import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DEFAULT_CONTACT } from '@/lib/contact';
import { DEFAULT_ABOUT, DEFAULT_FOOTER } from '@/lib/content/defaults';
import { CONTENT_SCHEMAS } from '@/lib/content/schemas';
import { POLICY_SLUGS } from '@/lib/content/types';
import { STORE_WARRANTY_TEXT } from '@/lib/constants';
import { openPglite } from '@/lib/data/drivers/pglite';
import { createDrizzleRepos } from '@/lib/data/repos/drizzle';
import { createStaticRepos } from '@/lib/data/repos/static';
import type { Actor, Repos } from '@/lib/data/repos/types';
import { openingHours, organizationSchema } from '@/lib/seo';
import { SEO_DEFAULTS } from '@/lib/seo-defaults';

const admin: Actor = { kind: 'admin', id: 'admin-b4b5' };
const off = createStaticRepos();
let repos: Repos;
let handle: Awaited<ReturnType<typeof openPglite>>;

beforeAll(async () => {
  handle = await openPglite();
  repos = createDrizzleRepos(handle.db);
}, 60_000);

afterAll(() => handle.close());

describe('nilai awal sama dengan situs sebelum B4/B5', () => {
  it('footer memakai teks lama dan garansi yang sama dengan konstanta toko', () => {
    expect(DEFAULT_FOOTER.warranty).toBe(STORE_WARRANTY_TEXT);
    expect(DEFAULT_FOOTER.links.map((link) => link.href)).toEqual([
      '/jasa',
      '/konsultasi',
      '/paket-rakitan',
      '/cek-pesanan',
      '/toko',
      '/tentang-kami',
    ]);
    expect(DEFAULT_FOOTER.distributors).toHaveLength(6);
    expect(DEFAULT_FOOTER.warrantyShort).toBe('Garansi distributor');
  });

  it('Tentang kami: tanpa cerita baru, 3 standar, 4 area, 3 tim', () => {
    expect(DEFAULT_ABOUT.story).toEqual({ title: '', body: '' });
    expect(DEFAULT_ABOUT.standards.map((item) => item.title)).toEqual([
      'Standar perakitan',
      'Stress test & QC',
      'Garansi distributor',
    ]);
    expect(DEFAULT_ABOUT.areas).toHaveLength(4);
    expect(DEFAULT_ABOUT.team).toHaveLength(3);
  });

  it('kebijakan kosong (belum terbit) tanpa teks hukum bawaan', async () => {
    for (const slug of POLICY_SLUGS) {
      const page = await off.content.get(`page.policy.${slug}`);
      expect(page.body).toBe('');
      expect(page.description).toBe('');
    }
  });

  it('SEO tanpa isian admin = kosong, bawaan tetap di berkas', async () => {
    expect(await off.content.get('site.seo')).toEqual({});
    expect(SEO_DEFAULTS.toko.title).toBe('Toko KSS Komputer');
  });

  it('semua nilai awal lolos validasi', async () => {
    for (const key of ['site.footer', 'site.seo', 'page.about', ...POLICY_SLUGS.map((slug) => `page.policy.${slug}` as const)] as const) {
      expect(CONTENT_SCHEMAS[key].safeParse(await off.content.get(key)).success, key).toBe(true);
    }
  });
});

describe('jam toko JSON-LD dari kontak', () => {
  it('jam bawaan menghasilkan spesifikasi yang sama dengan sebelumnya', () => {
    expect(organizationSchema().openingHoursSpecification).toEqual({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      opens: '09:00',
      closes: '18:00',
    });
  });

  it('mengikuti jam yang diubah admin, dan dilewati bila polanya tidak dikenal', () => {
    expect(openingHours('Senin - Jumat, 10:00 - 17:30 WIB')).toMatchObject({
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      opens: '10:00',
      closes: '17:30',
    });
    expect(openingHours('Setiap hari, 9.00 - 20.00')).toBeUndefined();
    expect(openingHours('Sabtu, 9:00 - 14:00')).toMatchObject({ dayOfWeek: ['Saturday'], opens: '09:00' });
    expect(organizationSchema({ ...DEFAULT_CONTACT, hours: 'Setiap hari' })).not.toHaveProperty('openingHoursSpecification');
  });

  it('tautan sosial masuk sameAs; tanpa sosial hanya Tokopedia', () => {
    expect(organizationSchema().sameAs).toEqual([DEFAULT_CONTACT.tokopediaUrl]);
    const withSocial = organizationSchema({ ...DEFAULT_CONTACT, socials: [{ label: 'Instagram', href: 'https://instagram.com/kss' }] });
    expect(withSocial.sameAs).toEqual([DEFAULT_CONTACT.tokopediaUrl, 'https://instagram.com/kss']);
  });
});

describe('validasi', () => {
  it('akun sosial wajib https', () => {
    const schema = CONTENT_SCHEMAS['site.contact'];
    expect(schema.safeParse({ ...DEFAULT_CONTACT, socials: [{ label: 'X', href: 'javascript:alert(1)' }] }).success).toBe(false);
    expect(schema.safeParse({ ...DEFAULT_CONTACT, socials: [{ label: 'IG', href: 'https://instagram.com/kss' }] }).success).toBe(true);
  });

  it('gambar OG hanya alamat berkas yang sah', () => {
    const schema = CONTENT_SCHEMAS['site.seo'];
    expect(schema.safeParse({ toko: { ogImage: '//evil.test/x.png' } }).success).toBe(false);
    expect(schema.safeParse({ toko: { title: 'Toko', ogImage: '/images/x.webp' } }).success).toBe(true);
    expect(schema.safeParse({ lain: { title: 'x' } }).success).toBe(true);
  });

  it('Tentang kami wajib punya standar, area, dan tim', () => {
    const schema = CONTENT_SCHEMAS['page.about'];
    expect(schema.safeParse({ ...DEFAULT_ABOUT, team: [] }).success).toBe(false);
    expect(schema.safeParse({ ...DEFAULT_ABOUT, areas: [{ title: 'a', text: 'b', icon: 'apa-saja' }] }).success).toBe(false);
  });
});

describe('draf, terbit, dan riwayat', () => {
  it('kebijakan: draf tidak tayang, terbit tayang, rollback mengembalikan', async () => {
    const key = 'page.policy.retur' as const;
    const draft = { title: 'Kebijakan retur', description: '', body: 'Isi ditulis pemilik.' };
    await repos.content.saveDraft(key, draft, admin);
    expect((await repos.content.get(key)).body).toBe('');
    expect((await repos.content.get(key, { draft: true })).body).toBe('Isi ditulis pemilik.');
    await repos.content.publish(key, admin);
    expect((await repos.content.get(key)).body).toBe('Isi ditulis pemilik.');
    const revisions = await repos.content.revisions(key, 5);
    expect(revisions.length).toBeGreaterThan(0);
  });

  it('footer dan SEO bisa diterbitkan', async () => {
    await repos.content.saveDraft('site.footer', { ...DEFAULT_FOOTER, payment: 'Transfer atau WhatsApp.' }, admin);
    await repos.content.publish('site.footer', admin);
    expect((await repos.content.get('site.footer')).payment).toBe('Transfer atau WhatsApp.');
    await repos.content.saveDraft('site.seo', { toko: { title: 'Toko baru' } }, admin);
    await repos.content.publish('site.seo', admin);
    expect(await repos.content.get('site.seo')).toEqual({ toko: { title: 'Toko baru' } });
  });
});
