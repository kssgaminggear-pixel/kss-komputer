import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CONTENT_SCHEMAS } from '@/lib/content/schemas';
import { isLive, scheduleState, todayWib } from '@/lib/content/schedule';
import { openPglite } from '@/lib/data/drivers/pglite';
import { createDrizzleRepos } from '@/lib/data/repos/drizzle';
import { createStaticRepos } from '@/lib/data/repos/static';
import type { Actor, Repos } from '@/lib/data/repos/types';
import { sniffImage } from '@/lib/media/sniff';
import { getMediaStorage } from '@/lib/media/storage';

const admin: Actor = { kind: 'admin', id: 'admin-test' };
const bytes = (...parts: (number | string)[]) =>
  Uint8Array.from(parts.flatMap((part) => (typeof part === 'number' ? [part] : [...part].map((c) => c.charCodeAt(0)))));

describe('jadwal', () => {
  it('memakai tanggal WIB dan menghitung kedua batas', () => {
    expect(todayWib(Date.parse('2026-12-04T18:00:00Z'))).toBe('2026-12-05');
    expect(isLive({}, '2026-12-05')).toBe(true);
    expect(isLive({ startsAt: '2026-12-05', endsAt: '2026-12-05' }, '2026-12-05')).toBe(true);
    expect(scheduleState({ endsAt: '2026-12-04' }, '2026-12-05')).toBe('expired');
    expect(scheduleState({ startsAt: '2026-12-06' }, '2026-12-05')).toBe('upcoming');
  });
});

describe('nilai awal', () => {
  const off = createStaticRepos();

  it('sama dengan hero Beranda yang tayang', async () => {
    const slides = await off.content.get('home.hero');
    expect(slides.map((slide) => slide.title)).toEqual([
      'PC bermasalah? Kami cari sebabnya.',
      'Rakit PC sesuai kebutuhan Anda.',
      'Bersih, adem, siap kerja lagi.',
    ]);
    expect(slides.every((slide) => slide.eyebrow && slide.media.video && slide.media.kind === 'illustration')).toBe(true);
  });

  it('banner yang tayang sekarang hanya pilih-casing, di Beranda dan Toko', async () => {
    const live = (await off.content.get('promo.banners')).filter((banner) => isLive(banner, '2026-12-05'));
    expect(live.map((banner) => [banner.id, banner.placement])).toEqual([['pilih-casing', 'both']]);
  });
});

describe('validasi editor', () => {
  it('menolak slide ganda, judul panjang, dan tautan berbahaya', async () => {
    const [slide] = await createStaticRepos().content.get('home.hero');
    const ok = (value: unknown) => CONTENT_SCHEMAS['home.hero'].safeParse(value).success;
    expect(ok([slide])).toBe(true);
    expect(ok([slide, slide])).toBe(false);
    expect(ok([{ ...slide, title: 'x'.repeat(61) }])).toBe(false);
    expect(ok([{ ...slide, primary: { label: 'a', href: 'javascript:alert(1)' } }])).toBe(false);
    expect(ok([{ ...slide, media: { ...slide.media, desktop: '//jahat.example/a.png' } }])).toBe(false);
    expect(ok([{ ...slide, media: { ...slide.media, alt: ' ' } }])).toBe(false);
  });
});

describe('berkas unggahan', () => {
  it('mengenali gambar dari byte awal', () => {
    expect(sniffImage(bytes(0xff, 0xd8, 0xff, 0xe0, '00000000'))).toBe('image/jpeg');
    expect(sniffImage(bytes(0x89, 'PNG\r\n\x1a\n', '0000'))).toBe('image/png');
    expect(sniffImage(bytes('RIFF0000WEBP'))).toBe('image/webp');
    expect(sniffImage(bytes('0000ftypavif'))).toBe('image/avif');
    expect(sniffImage(bytes('<svg xmlns="x">'))).toBeNull();
    expect(sniffImage(bytes('0000ftypisom'))).toBeNull();
    expect(sniffImage(bytes('GIF89a000000'))).toBeNull();
  });

  it('memilih tempat simpan sesuai mode', () => {
    expect(getMediaStorage({ NODE_ENV: 'development' })?.id).toBe('local');
    expect(getMediaStorage({ NODE_ENV: 'production' })).toBeNull();
    expect(getMediaStorage({ NODE_ENV: 'production', DATABASE_URL: 'postgres://x' })).toBeNull();
    expect(getMediaStorage({ NODE_ENV: 'production', DATABASE_URL: 'postgres://x', BLOB_READ_WRITE_TOKEN: 't' })?.id).toBe('blob');
    // Hosting sendiri: Postgres + folder disk.
    expect(getMediaStorage({ NODE_ENV: 'production', DATABASE_URL: 'postgres://x', MEDIA_DIR: 'D:/kss-media' })?.id).toBe('local');
    // Tanpa database, folder saja tidak mengaktifkan unggah.
    expect(getMediaStorage({ NODE_ENV: 'production', MEDIA_DIR: 'D:/kss-media' })).toBeNull();
  });
});

describe('status draf', () => {
  let repos: Repos;
  let handle: Awaited<ReturnType<typeof openPglite>>;
  beforeAll(async () => {
    handle = await openPglite();
    repos = createDrizzleRepos(handle.db);
  }, 60_000);
  afterAll(() => handle.close());

  it('berubah saat disimpan lalu diterbitkan', async () => {
    const slides = await repos.content.get('home.hero');
    expect(await repos.content.state('home.hero')).toMatchObject({ hasDraft: false, publishedVersion: 0 });
    await repos.content.saveDraft('home.hero', [{ ...slides[0], title: 'Judul baru' }], admin);
    expect(await repos.content.state('home.hero')).toMatchObject({ hasDraft: true, draftVersion: 1 });
    expect((await repos.content.get('home.hero'))[0].title).toBe(slides[0].title);
    await repos.content.publish('home.hero', admin);
    expect(await repos.content.state('home.hero')).toMatchObject({ hasDraft: false, publishedVersion: 1 });
    expect((await repos.content.get('home.hero'))[0].title).toBe('Judul baru');
  });
});
