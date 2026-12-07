import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { serviceInputSchema } from '@/lib/catalog/admin-input';
import { DEFAULT_HOME_BLOCKS } from '@/lib/content/defaults';
import { DEFAULT_LABELS, orderLabel, stageLabel } from '@/lib/content/labels';
import { CONTENT_SCHEMAS } from '@/lib/content/schemas';
import { WA_KEYS, type ContentKey } from '@/lib/content/types';
import { DEFAULT_WA, fillWa, placeholdersOf, waProblem } from '@/lib/content/wa';
import { SERVICE_STAGE_LABELS } from '@/lib/constants';
import { openPglite } from '@/lib/data/drivers/pglite';
import { createDrizzleRepos } from '@/lib/data/repos/drizzle';
import { createStaticRepos } from '@/lib/data/repos/static';
import type { Actor, Repos } from '@/lib/data/repos/types';
import { ticketWhatsAppUrl } from '@/lib/service-notify';
import { SLOT_IDS } from '@/lib/media/slots';

const admin: Actor = { kind: 'admin', id: 'admin-b6' };
const off = createStaticRepos();
let repos: Repos;
let handle: Awaited<ReturnType<typeof openPglite>>;

beforeAll(async () => {
  handle = await openPglite();
  repos = createDrizzleRepos(handle.db);
}, 60_000);

afterAll(() => handle.close());

describe('nilai awal sama dengan situs sebelum B6', () => {
  it('pesan WhatsApp menghasilkan teks yang sama dengan yang dulu tertulis di tombol', () => {
    expect(fillWa(DEFAULT_WA.booking, { layanan: 'Deep Cleaning' })).toBe('Halo KSS Komputer, saya ingin booking layanan: *Deep Cleaning*');
    expect(fillWa(DEFAULT_WA.serviceAsk, { layanan: 'Rakit PC' })).toBe('Halo KSS Komputer, saya ingin tanya layanan: *Rakit PC*');
    expect(fillWa(DEFAULT_WA.productAsk, { produk: 'SSD 1TB', tautan: 'https://www.kssgo.com/toko/ssd' })).toBe(
      'Halo KSS Komputer, saya mau tanya produk ini:\n*SSD 1TB*\nhttps://www.kssgo.com/toko/ssd'
    );
    expect(fillWa(DEFAULT_WA.orderAsk, { kode: 'KSS-1' })).toBe('Halo KSS Komputer, saya mau tanya pesanan KSS-1.');
    expect(fillWa(DEFAULT_WA.ticketAsk, { kode: 'SRV-AAAA' })).toBe('Halo KSS Komputer, saya ingin menanyakan servis dengan kode SRV-AAAA.');
    expect(fillWa(DEFAULT_WA.general)).toBe('Halo KSS Komputer, saya ingin konsultasi dari website.');
    expect(fillWa(DEFAULT_WA.consult)).toBe('Halo Teknisi KSS Komputer, saya ingin konsultasi jadwal service/rakit PC');
    expect(fillWa(DEFAULT_WA.trackAsk)).toBe('Halo KSS Komputer, saya ingin menanyakan status servis/rakitan saya.');
    expect(fillWa(DEFAULT_WA.forgotPassword)).toBe('Halo KSS Komputer, saya lupa sandi akun. Mohon kirim tautan atur sandi.');
  });

  it('nama status dan tahap sama dengan sebelumnya', () => {
    expect(orderLabel(DEFAULT_LABELS, 'awaiting_payment')).toBe('Menunggu pembayaran');
    expect(orderLabel(DEFAULT_LABELS, 'refunded')).toBe('Dana dikembalikan');
    expect(stageLabel(DEFAULT_LABELS, 'awaiting_approval')).toBe('Menunggu persetujuan');
    expect(stageLabel(DEFAULT_LABELS, 'tidak-dikenal')).toBe('tidak-dikenal');
    expect(SERVICE_STAGE_LABELS).toEqual(DEFAULT_LABELS.serviceStage);
  });

  it('blok beranda awal: 4 butir info toko dan 4 langkah, tanpa klaim baru', () => {
    expect(DEFAULT_HOME_BLOCKS.trust.map((item) => item.kind)).toEqual(['address', 'hours', 'text', 'text']);
    expect(DEFAULT_HOME_BLOCKS.trust.slice(2).map((item) => item.title)).toEqual(['Stress test 24 jam', 'Garansi distributor']);
    expect(DEFAULT_HOME_BLOCKS.process.map((step) => step.title)).toEqual(['Konsultasi', 'Rakit', 'Uji', 'Ambil / kirim']);
    for (const step of DEFAULT_HOME_BLOCKS.process) expect(SLOT_IDS).toContain(step.slot);
  });

  it('mode off mengembalikan nilai awal dan semuanya lolos validasi', async () => {
    for (const key of ['site.wa', 'site.labels', 'home.blocks', 'site.slots'] as ContentKey[]) {
      expect(CONTENT_SCHEMAS[key].safeParse(await off.content.get(key)).success, key).toBe(true);
    }
    expect(await off.content.get('site.slots')).toEqual({});
  });

  it('pesan servis ke pelanggan memakai nama tahap dari CMS', () => {
    const base = { phone: '6281200000000', name: 'Budi', code: 'SRV-1', stage: 'ready' };
    const text = (url: string) => decodeURIComponent(url.split('text=')[1]);
    expect(text(ticketWhatsAppUrl(base))).toContain('Status: Siap diambil');
    const labels = { ...DEFAULT_LABELS, serviceStage: { ...DEFAULT_LABELS.serviceStage, ready: 'Bisa dijemput' } };
    expect(text(ticketWhatsAppUrl({ ...base, labels }))).toContain('Status: Bisa dijemput');
  });
});

describe('templat pesan WhatsApp', () => {
  it('mengisi placeholder dan mengosongkan yang tak punya nilai', () => {
    expect(fillWa('Halo {kode} dan {lain}', { kode: 'A1' })).toBe('Halo A1 dan');
    expect(placeholdersOf('{kode} {kode} {produk}')).toEqual(['kode', 'produk']);
  });

  it('menolak placeholder asing dan yang wajib hilang', () => {
    expect(waProblem('orderAsk', 'Pesanan saya')).toBe('Wajib memuat {kode}.');
    expect(waProblem('orderAsk', 'Pesanan {kode} {produk}')).toMatch(/tidak dikenal/);
    expect(waProblem('general', 'Halo {kode}')).toBe('Pesan ini tidak memakai placeholder.');
    expect(waProblem('productAsk', 'Tanya {produk}')).toBeNull();
    const schema = CONTENT_SCHEMAS['site.wa'];
    expect(schema.safeParse({ ...DEFAULT_WA, booking: 'Booking tanpa nama' }).success).toBe(false);
    expect(schema.safeParse({ ...DEFAULT_WA, general: '   ' }).success).toBe(false);
    expect(schema.safeParse({ ...DEFAULT_WA, booking: 'Booking {layanan}' }).success).toBe(true);
    expect(WA_KEYS.every((key) => waProblem(key, DEFAULT_WA[key]) === null)).toBe(true);
  });
});

describe('validasi blok, status, slot, dan jasa', () => {
  it('blok beranda: batas butir dan slot wajib dikenal', () => {
    const schema = CONTENT_SCHEMAS['home.blocks'];
    const [first, second] = DEFAULT_HOME_BLOCKS.process;
    expect(schema.safeParse(DEFAULT_HOME_BLOCKS).success).toBe(true);
    expect(schema.safeParse({ ...DEFAULT_HOME_BLOCKS, process: [first] }).success).toBe(false);
    expect(schema.safeParse({ ...DEFAULT_HOME_BLOCKS, process: [first, { ...second, slot: 'slot.tidak.ada' }] }).success).toBe(false);
    expect(schema.safeParse({ ...DEFAULT_HOME_BLOCKS, trust: [{ icon: 'activity', kind: 'text', title: '', detail: '' }] }).success).toBe(false);
    expect(schema.safeParse({ ...DEFAULT_HOME_BLOCKS, trust: [] }).success).toBe(false);
  });

  it('nama status tidak boleh kosong', () => {
    const schema = CONTENT_SCHEMAS['site.labels'];
    expect(schema.safeParse({ ...DEFAULT_LABELS, orderStatus: { ...DEFAULT_LABELS.orderStatus, paid: ' ' } }).success).toBe(false);
    expect(schema.safeParse({ ...DEFAULT_LABELS, orderStatus: { ...DEFAULT_LABELS.orderStatus, paid: 'Sudah dibayar' } }).success).toBe(true);
  });

  it('slot: hanya id bawaan dan gambar dengan alamat sah', () => {
    const schema = CONTENT_SCHEMAS['site.slots'];
    const ref = { desktop: '/images/x.webp', alt: 'Gambar uji', kind: 'photo' as const };
    expect(schema.safeParse({ [SLOT_IDS[0]]: ref }).success).toBe(true);
    expect(schema.safeParse({ 'slot.asing': ref }).success).toBe(false);
    expect(schema.safeParse({ [SLOT_IDS[0]]: { ...ref, desktop: '//evil.test/x.png' } }).success).toBe(false);
  });

  it('jasa: tidak termasuk dan langkah kerja dibatasi', () => {
    const base = { title: 'Jasa', summary: 'Ringkas', duration: '1 jam', priceFromIdr: null, badge: null, features: [], includes: [], excludes: [], steps: [], active: true };
    expect(serviceInputSchema.safeParse(base).success).toBe(true);
    expect(serviceInputSchema.safeParse({ ...base, steps: Array.from({ length: 9 }, (_, i) => `Langkah ${i}`) }).success).toBe(false);
    expect(serviceInputSchema.safeParse({ ...base, excludes: ['Biaya komponen'] }).success).toBe(true);
  });
});

describe('draf, terbit, dan rollback', () => {
  it('pesan WhatsApp: draf tidak tayang sampai diterbitkan', async () => {
    expect((await repos.content.get('site.wa')).orderAsk).toBe(DEFAULT_WA.orderAsk);
    await repos.content.saveDraft('site.wa', { ...DEFAULT_WA, orderAsk: 'Halo, soal pesanan {kode}.' }, admin);
    expect((await repos.content.get('site.wa')).orderAsk).toBe(DEFAULT_WA.orderAsk);
    expect((await repos.content.get('site.wa', { draft: true })).orderAsk).toBe('Halo, soal pesanan {kode}.');
    await repos.content.publish('site.wa', admin);
    expect((await repos.content.get('site.wa')).orderAsk).toBe('Halo, soal pesanan {kode}.');
  });

  it('status, blok, dan slot bisa diterbitkan', async () => {
    await repos.content.saveDraft('site.labels', { ...DEFAULT_LABELS, orderStatus: { ...DEFAULT_LABELS.orderStatus, processing: 'Sedang dikerjakan' } }, admin);
    await repos.content.publish('site.labels', admin);
    expect(orderLabel(await repos.content.get('site.labels'), 'processing')).toBe('Sedang dikerjakan');

    const process = DEFAULT_HOME_BLOCKS.process.map((step, index) => (index === 0 ? { ...step, title: 'Cek kebutuhan' } : step));
    await repos.content.saveDraft('home.blocks', { ...DEFAULT_HOME_BLOCKS, process }, admin);
    await repos.content.publish('home.blocks', admin);
    expect((await repos.content.get('home.blocks')).process[0].title).toBe('Cek kebutuhan');

    const ref = { desktop: '/images/x.webp', alt: 'Gambar uji', kind: 'photo' as const };
    await repos.content.saveDraft('site.slots', { 'home.konsultasi': ref }, admin);
    await repos.content.publish('site.slots', admin);
    expect(await repos.content.get('site.slots')).toEqual({ 'home.konsultasi': ref });
  });
});

describe('jasa: tidak termasuk dan langkah kerja', () => {
  it('disimpan di overlay dan sampai ke halaman publik', async () => {
    const [first] = await repos.services.listAdmin();
    await repos.services.upsert(
      { ...first, body: { ...first.body, excludes: ['Biaya komponen pengganti'], steps: ['Cek unit', 'Bersihkan', 'Uji'] } },
      admin
    );
    const publicRow = await repos.services.getPublic(first.slug);
    expect(publicRow?.excludes).toEqual(['Biaya komponen pengganti']);
    expect(publicRow?.steps).toEqual(['Cek unit', 'Bersihkan', 'Uji']);
  });
});
