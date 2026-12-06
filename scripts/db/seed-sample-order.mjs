/**
 * Dev saja: membuat satu pelanggan contoh, satu pesanan berisi satu produk Toko nyata, dan
 * pembayaran lunas lewat simulator. Invoice terbit lewat jalur otomatis repositori (WP C2/C3).
 * Hanya untuk database lokal PGlite (.data/pglite); ditolak bila DATABASE_URL, produksi, atau Vercel.
 * Idempoten. Tambahkan --reset-password untuk membuat sandi baru bagi akun contoh yang sudah ada.
 */
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { register } from 'node:module';
import { loadEnv, ROOT } from './connect.mjs';

const resetPassword = process.argv.includes('--reset-password');
loadEnv();

const refusal =
  process.env.DATABASE_URL || process.env.NODE_ENV === 'production' || process.env.VERCEL_ENV || process.env.VERCEL
    ? 'Ditolak: skrip ini hanya untuk database lokal PGlite (tanpa DATABASE_URL, NODE_ENV=production, atau Vercel).'
    : null;
if (refusal) {
  console.error(refusal);
  process.exit(1);
}

register('./alias-loader.mjs', import.meta.url);
const { openPglite } = await import('../../src/lib/data/drivers/pglite.ts');
const { createDrizzleRepos } = await import('../../src/lib/data/repos/drizzle/index.ts');
const { hashPassword, passwordProblem } = await import('../../src/lib/auth/password.ts');
const { isQuoteListing, toDisplayName } = await import('../../src/lib/marketplace/display.ts');
const { normalizePhone } = await import('../../src/lib/data/repos/drizzle/accounts.ts');
const { PAYMENT_WINDOW_MS } = await import('../../src/lib/orders/transitions.ts');

const SAMPLE_PHONE = '081200000000'; // jelas fiktif
const SAMPLE_NAME = 'Pelanggan Contoh';
const ACTOR = { kind: 'system', id: 'seed-sample-order' };

/** Produk Toko nyata: aturan tampil sama dengan situs (aktif, berating, pernah terjual) dan harga pasti. */
function pickProduct() {
  const all = JSON.parse(readFileSync(path.join(ROOT, 'data', 'marketplace', 'products.json'), 'utf8'));
  const candidates = all
    .filter(
      (p) =>
        p.status === 'active' && p.rating > 0 && p.sold > 0 && p.stock === 'ready' && p.priceIdr > 0 && !isQuoteListing(p.name)
    )
    .sort((a, b) => b.sold - a.sold);
  if (candidates.length === 0) throw new Error('Tidak ada produk Toko yang bisa dipesan di data/marketplace.');
  return candidates[0];
}

const { db, close } = await openPglite(path.join(ROOT, '.data', 'pglite'));
try {
  const repos = createDrizzleRepos(db);

  // Pengaturan invoice: hanya nama merek bila belum diisi admin; selebihnya tidak diisi.
  const seller = await repos.content.get('invoice.settings');
  if (!seller.sellerName.trim()) {
    await repos.content.saveDraft('invoice.settings', { ...seller, sellerName: 'KSS Komputer' }, ACTOR);
    await repos.content.publish('invoice.settings', ACTOR);
    console.log('Pengaturan invoice kosong: nama penjual diisi "KSS Komputer" (alamat dan NPWP dibiarkan kosong).');
  }

  // Akun pelanggan contoh
  let password = null;
  let user = await repos.users.findForLogin('customer', SAMPLE_PHONE);
  if (!user) {
    password = randomBytes(12).toString('base64url');
    if (passwordProblem(password)) throw new Error(passwordProblem(password));
    user = await repos.users.createCustomer({ name: SAMPLE_NAME, phoneWa: SAMPLE_PHONE, passwordHash: await hashPassword(password) });
  } else if (resetPassword) {
    password = randomBytes(12).toString('base64url');
    await repos.users.setPasswordHash(user.id, await hashPassword(password));
  }

  // Pesanan
  const existing = (await repos.orders.listForCustomer(user.id))[0];
  let code = existing?.code;
  if (!code) {
    const product = pickProduct();
    const order = await repos.orders.createFromCheckout(
      {
        customerId: user.id,
        fulfillment: 'delivery',
        address: {
          recipient: SAMPLE_NAME,
          phoneWa: normalizePhone(SAMPLE_PHONE),
          line: 'Jl. Contoh No. 1 (alamat contoh)',
          city: 'Kota Contoh',
          postalCode: '12345',
        },
        notes: 'Pesanan contoh untuk melihat tampilan invoice.',
        lines: [
          {
            kind: 'produk',
            refId: product.id,
            name: toDisplayName(product.name),
            image: product.image || null,
            unitPriceIdr: product.priceIdr,
            qty: 1,
          },
        ],
      },
      { kind: 'customer', id: user.id }
    );
    code = order.code;
  }

  let order = await repos.orders.getByCode(code);
  // Pengiriman perlu ongkir lebih dulu; nilai 0 agar tidak mengarang tarif.
  if (order.status === 'awaiting_shipping_quote') order = await repos.orders.setShippingFee(code, 0, ACTOR);
  if (order.status === 'awaiting_payment') {
    const payment = await repos.payments.start(
      {
        orderCode: code,
        provider: 'simulator',
        providerRef: `SIM-${randomBytes(8).toString('hex')}`,
        uniqueAmount: false,
        expiresAt: new Date(Date.now() + PAYMENT_WINDOW_MS),
      },
      { kind: 'customer', id: user.id }
    );
    await repos.payments.settle(payment.id, 'paid', { kind: 'system', id: 'simulator' });
  }

  const invoice = await repos.invoices.getByOrderCode(code);
  if (!invoice) throw new Error('Invoice belum terbit; periksa status pesanan.');
  const rupiah = new Intl.NumberFormat('id-ID').format(invoice.totalIdr);

  console.log('');
  console.log(`Pesanan : ${code} (total Rp ${rupiah})`);
  console.log(`Invoice : ${invoice.number} (${invoice.status})`);
  console.log(`Login pelanggan: nomor ${SAMPLE_PHONE}`);
  console.log(
    password
      ? `Sandi (hanya untuk akun lokal ini): ${password}`
      : 'Sandi: tidak diubah (akun sudah ada). Jalankan dengan --reset-password untuk sandi baru.'
  );
  console.log(`Invoice pelanggan: /akun/pesanan/${code}/invoice`);
  console.log(`Invoice admin    : /admin/invoice (nomor ${invoice.number})`);
} finally {
  await close();
}
