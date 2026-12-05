import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('next/cache', () => ({ cacheTag: () => {}, cacheLife: () => {} }));

import { CONTENT_SCHEMAS } from '@/lib/content/schemas';
import { getStaticContent } from '@/lib/data/repos/static/content';
import { registerCustomer } from '@/lib/dal/customer';
import { customerInvoice } from '@/lib/dal/invoices';
import { getRepos } from '@/lib/data';
import { getDb } from '@/lib/data/mode';
import { invoiceSlug, nextInvoiceNumber, numberFromSlug } from '@/lib/invoices/numbering';
import { toInvoiceView } from '@/lib/invoices/view';

const admin = { kind: 'admin' as const, id: 'admin-uji' };
let buyer: string;
let other: string;

async function register(phoneWa: string) {
  const result = await registerCustomer(
    { name: 'Pembeli Uji', phoneWa, email: '', password: 'kuda-biru-lari-pagi', consent: true },
    `ip-${phoneWa}`
  );
  if (!result.ok) throw new Error(result.error);
  return result.userId;
}

async function newOrder(customerId = buyer) {
  return (await getRepos()).orders.createFromCheckout(
    {
      customerId,
      fulfillment: 'pickup',
      lines: [{ kind: 'paket', refId: 'paket-uji', name: 'Paket Uji', unitPriceIdr: 5_000_000, qty: 1 }],
    },
    { kind: 'customer', id: customerId }
  );
}

beforeAll(async () => {
  buyer = await register('081200000201');
  other = await register('081200000202');
}, 60_000);

afterAll(() => {
  (globalThis as typeof globalThis & { __kssDb?: unknown }).__kssDb = undefined;
});

describe('penomoran', () => {
  it('format, reset per bulan menurut WIB', async () => {
    const db = (await getDb())!;
    expect(await nextInvoiceNumber(db, new Date('2031-01-15T00:00:00Z'))).toBe('INV/KSS/2031/01/0001');
    expect(await nextInvoiceNumber(db, new Date('2031-01-16T00:00:00Z'))).toBe('INV/KSS/2031/01/0002');
    // 18.00 UTC tanggal 31 sudah 1 Februari di Jakarta.
    expect(await nextInvoiceNumber(db, new Date('2031-01-31T18:00:00Z'))).toBe('INV/KSS/2031/02/0001');
  });

  it('20 pesanan lunas bersamaan mendapat nomor berurutan tanpa ganda', async () => {
    const repos = await getRepos();
    const orders = [];
    for (let index = 0; index < 20; index += 1) orders.push(await newOrder());
    await Promise.all(orders.map((order) => repos.orders.transition(order.code, 'paid', admin)));
    const numbers = await Promise.all(orders.map(async (order) => (await repos.invoices.getByOrderCode(order.code))!.number));
    const suffixes = numbers.map((number) => Number(number.slice(-4))).sort((a, b) => a - b);
    expect(new Set(numbers).size).toBe(20);
    expect(suffixes[19] - suffixes[0]).toBe(19);
  });

  it('slug alamat bolak-balik', () => {
    expect(numberFromSlug(invoiceSlug('INV/KSS/2026/12/0001'))).toBe('INV/KSS/2026/12/0001');
    expect(numberFromSlug('INV-KSS-2026-12-1/../x')).toBeNull();
  });
});

describe('isi dan siklus invoice', () => {
  it('nominal = total pesanan tanpa kode unik, snapshot tidak berubah', async () => {
    const repos = await getRepos();
    const order = await newOrder();
    const payment = await repos.payments.start(
      { orderCode: order.code, provider: 'manual', uniqueAmount: true, expiresAt: new Date(Date.now() + 60_000) },
      admin
    );
    expect(payment.amountIdr).toBeGreaterThan(order.totalIdr);
    await repos.payments.settle(payment.id, 'paid', admin);
    const invoice = (await repos.invoices.getByOrderCode(order.code))!;
    expect(invoice).toMatchObject({ status: 'paid', totalIdr: order.totalIdr });

    await repos.content.saveDraft(
      'invoice.settings',
      { sellerName: 'Nama Baru', sellerAddress: 'Alamat Baru', isPkp: false, footerNote: '', dueDays: 3 },
      admin
    );
    await repos.content.publish('invoice.settings', admin);
    await repos.orders.transition(order.code, 'processing', admin);
    const after = (await repos.invoices.getByOrderCode(order.code))!;
    expect(after.snapshot).toEqual(invoice.snapshot);
    expect(after.number).toBe(invoice.number);
  });

  it('pesanan orang lain tidak terbaca; tampilan tanpa telepon pembeli', async () => {
    const repos = await getRepos();
    const order = await newOrder();
    await repos.orders.transition(order.code, 'paid', admin);
    expect(await customerInvoice(other, order.code)).toBeNull();
    expect((await customerInvoice(buyer, order.code))?.totalIdr).toBe(order.totalIdr);
    const view = toInvoiceView((await repos.invoices.getByOrderCode(order.code))!);
    expect(JSON.stringify(view)).not.toMatch(/phoneWa|6281200000201|costPrice|sellPrice/);
  });

  it('batal tidak memakai ulang nomor; invoice belum lunas ikut batal bersama pesanan', async () => {
    const repos = await getRepos();
    const first = await newOrder();
    const issued = await repos.invoices.issueForOrder(first.code, admin);
    expect(issued.status).toBe('issued');
    await repos.orders.transition(first.code, 'cancelled', admin);
    expect((await repos.invoices.getByNumber(issued.number))!.status).toBe('void');
    await expect(repos.invoices.void(issued.number, 'lagi', admin)).rejects.toThrow();

    const second = await newOrder();
    const next = await repos.invoices.issueForOrder(second.code, admin);
    expect(Number(next.number.slice(-4))).toBe(Number(issued.number.slice(-4)) + 1);
  });

  it('tautan dicabut atau akun dihapus: token tidak berlaku', async () => {
    const repos = await getRepos();
    const gone = await register('081200000203');
    const order = await newOrder(gone);
    await repos.orders.transition(order.code, 'paid', admin);
    const { number } = (await repos.invoices.getByOrderCode(order.code))!;
    const first = await repos.invoices.createPublicLink(number, admin);
    const second = await repos.invoices.createPublicLink(number, admin);
    expect(await repos.invoices.getByPublicToken(first.token)).toBeNull();
    expect((await repos.invoices.getByPublicToken(second.token))?.number).toBe(number);
    await repos.users.softDelete(gone, { kind: 'customer', id: gone });
    expect(await repos.invoices.getByPublicToken(second.token)).toBeNull();
  });
});

describe('pengaturan', () => {
  it('awalnya kosong dan tidak boleh menyebut faktur pajak', () => {
    const initial = getStaticContent('invoice.settings');
    expect(initial).toMatchObject({ sellerName: '', sellerAddress: '', footerNote: '', isPkp: false });
    const schema = CONTENT_SCHEMAS['invoice.settings'];
    expect(schema.safeParse(initial).success).toBe(true);
    expect(schema.safeParse({ ...initial, footerNote: 'Ini Faktur Pajak' }).success).toBe(false);
  });
});
