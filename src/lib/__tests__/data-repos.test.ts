import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { sql } from 'drizzle-orm';
import bannersJson from '../../../data/marketplace/banners.json';
import { CONTENT_SCHEMAS } from '@/lib/content/schemas';
import type { ContentKey } from '@/lib/content/types';
import { openPglite } from '@/lib/data/drivers/pglite';
import { StorageDisabledError } from '@/lib/data/errors';
import { createDrizzleRepos } from '@/lib/data/repos/drizzle';
import { createStaticRepos } from '@/lib/data/repos/static';
import type { Actor, Repos } from '@/lib/data/repos/types';
import { SAMPLE_STATEMENTS } from '@/lib/data/sample';
import { SERVICE_FAQS, STORE_FAQS } from '@/lib/faq';
import { getPublicPrebuilts, getPublicServices } from '@/lib/server-catalog';

const admin: Actor = { kind: 'admin', id: 'admin-test' };
let repos: Repos;
let handle: Awaited<ReturnType<typeof openPglite>>;

beforeAll(async () => {
  handle = await openPglite();
  repos = createDrizzleRepos(handle.db);
}, 60_000);

afterAll(() => handle.close());
afterEach(() => vi.useRealTimers());

describe('StaticRepos (mode off)', () => {
  const off = createStaticRepos();

  it('mengembalikan data yang sama dengan berkas sekarang', async () => {
    expect(await off.services.listPublic()).toEqual(getPublicServices());
    expect(await off.packages.listPublic()).toEqual(getPublicPrebuilts());
    expect(await off.content.get('site.faq')).toEqual({ service: SERVICE_FAQS, store: STORE_FAQS, checkout: [] });
    expect((await off.content.get('promo.banners')).map((banner) => banner.media.desktop)).toEqual(
      bannersJson.map((banner) => banner.image)
    );
    expect(await off.content.get('home.hero')).toHaveLength(3);
    expect(await off.content.get('payment.bank')).toBeNull();
  });

  it('menolak semua tulis dan transaksi', async () => {
    await expect(off.content.publish('home.hero', admin)).rejects.toBeInstanceOf(StorageDisabledError);
    await expect(off.users.countAdmins()).rejects.toBeInstanceOf(StorageDisabledError);
    await expect(off.orders.getByCode('x')).rejects.toBeInstanceOf(StorageDisabledError);
  });

  it('nilai awal konten lolos validasi editor', async () => {
    const keys = Object.keys(CONTENT_SCHEMAS) as ContentKey[];
    for (const key of keys) {
      expect(CONTENT_SCHEMAS[key].safeParse(await off.content.get(key)).success, key).toBe(true);
    }
  });
});

describe('konten', () => {
  it('draf, terbitkan, riwayat, dan kembalikan', async () => {
    const original = await repos.content.get('site.announcement');
    await repos.content.saveDraft('site.announcement', { enabled: true, text: 'Versi satu' }, admin);
    expect(await repos.content.get('site.announcement')).toEqual(original);
    expect((await repos.content.get('site.announcement', { draft: true })).text).toBe('Versi satu');

    await repos.content.publish('site.announcement', admin);
    await repos.content.saveDraft('site.announcement', { enabled: true, text: 'Versi dua' }, admin);
    await repos.content.publish('site.announcement', admin);
    const [latest, first] = await repos.content.revisions('site.announcement');
    expect(latest.version).toBe(2);
    await repos.content.rollback('site.announcement', first.id, admin);
    expect((await repos.content.get('site.announcement')).text).toBe('Versi satu');

    await repos.content.saveDraft('site.announcement', { enabled: false, text: 'dibuang' }, admin);
    await repos.content.discardDraft('site.announcement', admin);
    await expect(repos.content.publish('site.announcement', admin)).rejects.toThrow('draf');
  });

  it('menolak isi tidak sah dan menyimpan nilai null yang sah', async () => {
    await expect(repos.content.saveDraft('home.hero', [], admin)).rejects.toThrow('tidak sah');
    await repos.content.saveDraft('payment.bank', null, admin);
    await repos.content.publish('payment.bank', admin);
    expect(await repos.content.get('payment.bank')).toBeNull();
  });
});

describe('media, jasa, paket', () => {
  it('memaksa gambar AI jadi ilustrasi', async () => {
    const asset = await repos.media.create(
      { storage: 'local', key: 'a', url: '/a.webp', mime: 'image/webp', bytes: 1, alt: 'Uji', kind: 'photo', source: 'ai' },
      admin
    );
    expect(asset.kind).toBe('illustration');
    expect((await repos.media.update(asset.id, { kind: 'photo' }, admin)).kind).toBe('illustration');
    expect((await repos.media.list({ source: 'ai' })).total).toBe(1);
    await repos.media.remove(asset.id, admin);
    expect((await repos.media.list({})).total).toBe(0);
  });

  it('tanpa timpaan, keluaran sama dengan berkas; timpaan berlaku per slug', async () => {
    expect((await repos.services.listPublic()).map((item) => item.slug)).toEqual(
      getPublicServices()
        .filter((item) => item.isActive)
        .map((item) => item.slug)
    );
    expect(await repos.packages.listPublic()).toEqual(getPublicPrebuilts());

    const [service, second] = await repos.services.listAdmin();
    const { id, isSample, ...input } = service;
    await repos.services.upsert({ ...input, priceFromIdr: null, title: 'Judul baru' }, admin);
    expect(await repos.services.getPublic(service.slug)).toMatchObject({ id, title: 'Judul baru', price: undefined });
    expect(isSample).toBe(false);
    await repos.services.reorder([second.id, id], admin);
    expect((await repos.services.listAdmin())[0].id).toBe(second.id);

    const [pkg] = getPublicPrebuilts();
    await repos.packages.upsertOverlay({ slug: pkg.slug, priceOverrideIdr: 1234000 }, admin);
    expect((await repos.packages.getPublic(pkg.slug))?.totalBundlePrice).toBe(1234000);
    await repos.packages.upsertOverlay({ slug: pkg.slug, hidden: true }, admin);
    expect(await repos.packages.getPublic(pkg.slug)).toBeNull();
    await expect(repos.packages.upsertOverlay({ slug: 'tidak-ada' }, admin)).rejects.toThrow();
  });
});

describe('akun, sesi, batas percobaan', () => {
  it('klaim pemilik hanya sekali', async () => {
    expect(await repos.users.countAdmins()).toBe(0);
    const results = await Promise.all([
      repos.users.claimOwner({ name: 'A', email: 'A@uji.test', passwordHash: 'h' }),
      repos.users.claimOwner({ name: 'B', email: 'b@uji.test', passwordHash: 'h' }),
    ]);
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(await repos.users.countAdmins()).toBe(1);
  });

  it('buat, resolve, cabut, kedaluwarsa, dan diam terlalu lama', async () => {
    const user = await repos.users.createAdmin(
      { name: 'Staf', email: 'staf@uji.test', passwordHash: 'h', role: 'staff' },
      admin
    );
    expect((await repos.users.findForLogin('admin', 'STAF@uji.test'))?.id).toBe(user.id);
    expect(await repos.users.findForLogin('customer', 'staf@uji.test')).toBeNull();

    const first = await repos.sessions.create(user.id, 'admin', {});
    expect((await repos.sessions.resolve(first.token, 'admin'))?.role).toBe('staff');
    expect(await repos.sessions.resolve(first.token, 'customer')).toBeNull();
    const stored = await handle.db.execute(sql`select token_hash from sessions`);
    expect(JSON.stringify(stored)).not.toContain(first.token);
    await repos.sessions.revoke(first.token);
    expect(await repos.sessions.resolve(first.token, 'admin')).toBeNull();

    const idle = await repos.sessions.create(user.id, 'admin', {});
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.now() + 2 * 3600_000 + 1000);
    expect(await repos.sessions.resolve(idle.token, 'admin')).toBeNull();
    vi.useRealTimers();

    const old = await repos.sessions.create(user.id, 'admin', {});
    await handle.db.execute(sql`update sessions set expires_at = now() - interval '1 second'`);
    expect(await repos.sessions.resolve(old.token, 'admin')).toBeNull();

    const last = await repos.sessions.create(user.id, 'admin', {});
    await repos.users.setStatus(user.id, 'disabled', admin);
    expect(await repos.sessions.resolve(last.token, 'admin')).toBeNull();
  });

  it('pelanggan: nomor dinormalkan, reset sandi sekali pakai, hapus mengosongkan data', async () => {
    const user = await repos.users.createCustomer({ name: 'Pel', phoneWa: '0812-0000-1111', passwordHash: 'h' });
    expect(user.phoneWa).toBe('6281200001111');
    await expect(repos.users.createCustomer({ name: 'Lain', phoneWa: '081200001111', passwordHash: 'h' })).rejects.toThrow();
    const reset = await repos.users.createPasswordReset(user.id, 60);
    expect(await repos.users.consumePasswordReset(reset.token, 'baru')).toBe(true);
    expect(await repos.users.consumePasswordReset(reset.token, 'lagi')).toBe(false);
    await repos.users.softDelete(user.id, admin);
    expect(await repos.users.getById(user.id)).toBeNull();
    expect(await repos.users.findForLogin('customer', '081200001111')).toBeNull();
  });

  it('membatasi percobaan per jendela', async () => {
    const hit = () => repos.rateLimit.hit('uji', 'kunci', 300, 2);
    expect((await hit()).allowed).toBe(true);
    expect((await hit()).allowed).toBe(true);
    const third = await hit();
    expect(third.allowed).toBe(false);
    expect(third.retryAfterSec).toBeGreaterThan(0);
  });
});

describe('pesanan, pembayaran, invoice, penawaran', () => {
  const line = { kind: 'produk' as const, name: 'Barang uji', unitPriceIdr: 50000, qty: 2 };

  it('ongkir, transisi sah, invoice otomatis saat lunas', async () => {
    const order = await repos.orders.createFromCheckout(
      { customerId: null, fulfillment: 'delivery', lines: [line] },
      admin
    );
    expect(order.code).toMatch(/^KSS-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    expect(order.status).toBe('awaiting_shipping_quote');
    await expect(repos.orders.transition(order.code, 'paid', admin)).rejects.toThrow('tidak bisa');
    expect((await repos.orders.setShippingFee(order.code, 10000, admin)).totalIdr).toBe(110000);
    await repos.orders.transition(order.code, 'paid', admin);

    const invoices = await repos.invoices.listAdmin({});
    expect(invoices.total).toBe(1);
    expect(invoices.items[0]).toMatchObject({ status: 'paid', totalIdr: 110000 });
    const number = invoices.items[0].number;
    expect(number).toMatch(/^INV\/KSS\/\d{4}\/\d{2}\/0001$/);
    expect((await repos.invoices.issueForOrder(order.code, admin)).number).toBe(number);

    const { token } = await repos.invoices.createPublicLink(number, admin);
    expect((await repos.invoices.getByPublicToken(token))?.number).toBe(number);
    await repos.invoices.revokePublicLink(number, admin);
    expect(await repos.invoices.getByPublicToken(token)).toBeNull();
    await repos.invoices.void(number, 'uji batal', admin);
    expect((await repos.invoices.getByNumber(number))?.status).toBe('void');
  });

  it('nomor invoice berurutan pada penerbitan paralel', async () => {
    const created = [];
    for (let index = 0; index < 5; index += 1) {
      created.push(
        await repos.orders.createFromCheckout({ customerId: null, fulfillment: 'pickup', lines: [line] }, admin)
      );
    }
    const issued = await Promise.all(created.map((order) => repos.invoices.issueForOrder(order.code, admin)));
    const suffixes = issued.map((invoice) => invoice.number.slice(-4)).sort();
    expect(suffixes).toEqual(['0002', '0003', '0004', '0005', '0006']);
  });

  it('menolak baris tidak sah', async () => {
    for (const lines of [[], [{ ...line, qty: 0 }], [{ ...line, unitPriceIdr: -1 }]]) {
      await expect(
        repos.orders.createFromCheckout({ customerId: null, fulfillment: 'pickup', lines }, admin)
      ).rejects.toThrow();
    }
  });

  it('pembayaran: event ganda dikenali, status hanya maju', async () => {
    const order = await repos.orders.createFromCheckout({ customerId: null, fulfillment: 'pickup', lines: [line] }, admin);
    const payment = await repos.payments.create({ orderId: order.id, provider: 'manual', amountIdr: order.totalIdr });
    const event = { provider: 'manual' as const, providerEventId: 'evt-1', paymentId: payment.id, payload: {} };
    expect(await repos.payments.recordEvent(event)).toEqual({ duplicate: false });
    expect(await repos.payments.recordEvent(event)).toEqual({ duplicate: true });
    await repos.payments.markStatus(payment.id, 'review', admin);
    expect(await repos.payments.listPendingReview()).toHaveLength(1);
    await repos.payments.markStatus(payment.id, 'paid', admin);
    await expect(repos.payments.markStatus(payment.id, 'pending', admin)).rejects.toThrow();
  });

  it('penawaran draf, terkirim, disetujui idempoten dan tidak membawa field asing', async () => {
    const item = { kind: 'paket' as const, name: 'Rakitan uji', qty: 1, priceIdr: 900000, costPrice: 1 };
    const quote = await repos.quotes.create(
      { customerName: 'Uji', items: [item], validUntil: new Date(Date.now() + 86_400_000) },
      admin
    );
    expect(quote.status).toBe('draft');
    expect(await repos.quotes.getPublic(quote.code)).toBeNull();
    await expect(repos.quotes.accept(quote.code, admin)).rejects.toThrow();
    await repos.quotes.markSent(quote.code, admin);
    expect(JSON.stringify(await repos.quotes.getPublic(quote.code))).not.toContain('costPrice');
    await repos.quotes.markViewed(quote.code);
    expect((await repos.quotes.listAdmin({})).items[0].viewedAt).not.toBeNull();
    const order = await repos.quotes.accept(quote.code, admin);
    expect(order.source).toBe('quote');
    expect((await repos.quotes.accept(quote.code, admin)).code).toBe(order.code);
  });
});

describe('tiket dan audit', () => {
  it('lacak hanya dengan 4 digit benar, tanpa data pribadi, tahap hanya maju', async () => {
    const ticket = await repos.tickets.create(
      { customerName: 'Budi Santoso', phoneWa: '081299998888', device: 'PC', complaint: 'Tidak menyala' },
      admin
    );
    expect(await repos.tickets.lookupPublic(ticket.code, '0000')).toBeNull();
    const seen = await repos.tickets.lookupPublic(ticket.code, '8888');
    expect(seen?.maskedName).toBe('Bu**');
    expect(JSON.stringify(seen)).not.toMatch(/Santoso|81299998888/);
    const stored = await handle.db.execute(sql`select phone_wa_enc from service_tickets`);
    expect(JSON.stringify(stored)).not.toContain('81299998888');

    await repos.tickets.advance(ticket.code, 'diagnosis', admin, { public: 'Dicek' });
    await expect(repos.tickets.advance(ticket.code, 'received', admin)).rejects.toThrow('maju');
    expect((await repos.tickets.listAdmin({ stage: 'diagnosis' })).total).toBe(1);
  });

  it('audit tidak menyimpan sandi atau token', async () => {
    await repos.audit.log({
      actorId: 'x',
      action: 'uji',
      entity: 'uji',
      entityId: '1',
      after: { name: 'a', passwordHash: 'RAHASIA', token: 'RAHASIA' },
    });
    const { items } = await repos.audit.list({ entity: 'uji' });
    expect(items[0].after).toEqual({ name: 'a' });
  });

  it('data contoh bisa ditulis ulang tanpa duplikat', async () => {
    for (let round = 0; round < 2; round += 1) {
      for (const statement of SAMPLE_STATEMENTS) await handle.db.execute(sql.raw(statement));
    }
    expect((await repos.orders.getByCode('KSS-CNTH-0001'))?.isSample).toBe(true);
  });
});
