import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';

/**
 * Keranjang dan checkout. Alur penuh butuh `next dev` (mode lokal) dengan database `.data` baru:
 *   AUDIT_BASE_URL=http://localhost:3134 CHECKOUT_E2E=1 ADMIN_PASSWORD=<sama dengan server>
 * Tanpa CHECKOUT_E2E hanya keadaan mode `off` (`next start`) yang diperiksa.
 */
const LOCAL = Boolean(process.env.CHECKOUT_E2E);
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? '';
const SHOTS = process.env.CHECKOUT_SHOT_DIR;
const SIZES = [
  { name: 'hp', width: 390, height: 844 },
  { name: 'desktop', width: 1440, height: 900 },
];

const stamp = Date.now().toString().slice(-8);
const PHONE = `0813${stamp}`;
const PASSWORD = 'kuda-biru-lari-pagi';
const PACKAGE = '/paket-rakitan/kss-paket-silver';

async function checkLayout(page: Page, name: string) {
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await expect(page.locator('main h1, main h2').first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${name} ${size.name}`).toBeLessThanOrEqual(0);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${size.name}.png`, fullPage: true });
  }
}

const imagesLoaded = (page: Page, selector: string) =>
  expect.poll(() => page.locator(selector).first().evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);

async function addPackage(page: Page) {
  await page.goto(PACKAGE);
  await page.locator('[data-order-card]').getByRole('button', { name: /ke keranjang$/ }).click();
  const drawer = page.getByRole('dialog', { name: 'Keranjang toko' });
  await expect(drawer).toContainText('Total paket');
  await drawer.getByRole('link', { name: 'Checkout' }).click();
}

async function placeOrder(page: Page): Promise<string> {
  await expect(page.locator('[data-checkout-total]')).toBeVisible({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Buat pesanan' }).click();
  await expect(page).toHaveURL(/\/akun\/pesanan\/KSS-/, { timeout: 60_000 });
  return page.url().split('/').pop()!;
}

test('mode off: tanpa checkout, keranjang tetap lewat WhatsApp', async ({ page }) => {
  test.skip(LOCAL, 'Server lokal: checkout aktif');
  await page.goto(PACKAGE);
  await expect(page.locator('[data-order-card]').getByRole('button', { name: /ke keranjang$/ })).toHaveCount(0);
  await expect(page.locator('[data-order-card] [data-cara-pesan]')).toBeVisible();

  await page.goto('/toko');
  await page.locator('button[aria-label$="ke keranjang"]:enabled').first().click();
  const drawer = page.getByRole('dialog', { name: 'Keranjang toko' });
  await expect(drawer.getByRole('button', { name: 'Pesan via WhatsApp admin' })).toBeVisible();
  await expect(drawer.getByRole('link', { name: 'Checkout' })).toHaveCount(0);

  await page.goto('/checkout');
  await expect(page.getByRole('heading', { name: 'Checkout di situs belum aktif' })).toBeVisible();
  await page.goto('/keranjang');
  await expect(page.getByRole('main').getByRole('button', { name: 'Pesan via WhatsApp admin' })).toBeVisible();
  await checkLayout(page, 'off-keranjang');
});

test.describe('mode lokal', () => {
  test.skip(!LOCAL, 'CHECKOUT_E2E tidak diisi');
  test.describe.configure({ mode: 'serial' });
  test.setTimeout(240_000);

  let orderUrl = '';

  test('daftar, paket ke keranjang, checkout, bayar simulator, lunas', async ({ page }) => {
    await page.goto('/akun/daftar');
    await page.getByLabel('Nama').fill('Pembeli Uji');
    await page.getByLabel('Nomor WhatsApp').fill(PHONE);
    await page.getByLabel('Sandi', { exact: true }).fill(PASSWORD);
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Buat akun' }).click();
    await expect(page.getByRole('heading', { name: 'Halo, Pembeli Uji' })).toBeVisible({ timeout: 60_000 });

    await addPackage(page);
    await expect(page).toHaveURL(/\/checkout/);
    await imagesLoaded(page, 'main aside img');
    await checkLayout(page, 'checkout');
    const code = await placeOrder(page);
    orderUrl = `/akun/pesanan/${code}`;
    await expect(page.locator('[data-order-status="awaiting_payment"]')).toBeVisible();
    await checkLayout(page, 'pesanan');

    await page.getByRole('radio', { name: 'Simulator (uji coba)' }).check();
    await page.getByRole('button', { name: 'Bayar sekarang' }).click();
    await expect(page.getByText('Simulator — bukan pembayaran sungguhan')).toBeVisible({ timeout: 60_000 });
    await checkLayout(page, 'simulator');
    await page.getByRole('button', { name: 'Sukses' }).click();
    await expect(page.locator('[data-order-status="paid"]')).toBeVisible({ timeout: 60_000 });
  });

  test('rekening diisi admin, transfer, unggah bukti, admin setujui', async ({ page, browser, baseURL }) => {
    const adminContext = await browser.newContext({ baseURL, viewport: SIZES[1] });
    const admin = await adminContext.newPage();
    await admin.goto('/admin/login?next=/admin/pengaturan');
    await admin.getByLabel('Password admin lama').fill(ADMIN_PASSWORD);
    await admin.getByLabel('Nama').fill('Pemilik Uji');
    await admin.getByLabel('Email').fill('pemilik@contoh.test');
    await admin.getByLabel('Sandi baru (minimal 10 karakter)').fill(PASSWORD);
    await admin.getByRole('button', { name: 'Buat akun pemilik' }).click();
    await admin.waitForURL(/\/admin\/pengaturan/, { timeout: 60_000 });
    // Isian uji untuk database lokal sekali pakai; bukan rekening sungguhan.
    await admin.getByLabel('Nama bank').fill('Bank Uji');
    await admin.getByLabel('Nomor rekening').fill('00000-00000');
    await admin.getByLabel('Atas nama').fill('Rekening Uji');
    await admin.getByRole('button', { name: 'Simpan rekening' }).click();
    await expect(admin.getByText('Transfer bank aktif di checkout')).toBeVisible({ timeout: 60_000 });
    await checkLayout(admin, 'admin-rekening');

    await page.goto('/akun/masuk');
    await page.getByLabel('Nomor WhatsApp atau email').fill(PHONE);
    await page.getByLabel('Sandi', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Masuk', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Halo, Pembeli Uji' })).toBeVisible({ timeout: 60_000 });

    await addPackage(page);
    const code = await placeOrder(page);
    await page.getByRole('radio', { name: 'Transfer bank' }).check();
    await page.getByRole('button', { name: 'Bayar sekarang' }).click();
    await expect(page.locator('[data-bank-instructions]')).toContainText('00000-00000', { timeout: 60_000 });
    await checkLayout(page, 'transfer');

    const proof = await sharp({ create: { width: 400, height: 300, channels: 3, background: '#d9cbb5' } }).png().toBuffer();
    await page.locator('input[type="file"]').setInputFiles({ name: 'bukti.png', mimeType: 'image/png', buffer: proof });
    await page.getByRole('button', { name: 'Kirim bukti' }).click();
    await expect(page.locator('[data-order-status="payment_review"]')).toBeVisible({ timeout: 60_000 });

    await admin.goto('/admin/pembayaran');
    const card = admin.locator(`[data-review="${code}"]`);
    await expect(card).toBeVisible({ timeout: 60_000 });
    await imagesLoaded(admin, `[data-review="${code}"] img`);
    await checkLayout(admin, 'admin-pembayaran');
    const proofPath = (await card.locator('img').getAttribute('src'))!;

    // Bukti tidak publik: tanpa sesi dan pelanggan lain mendapat 404.
    const stranger = await browser.newContext({ baseURL });
    expect((await stranger.request.get(proofPath)).status()).toBe(404);
    const strangerPage = await stranger.newPage();
    await strangerPage.goto('/akun/daftar');
    await strangerPage.getByLabel('Nama').fill('Orang Lain');
    await strangerPage.getByLabel('Nomor WhatsApp').fill(`0814${stamp}`);
    await strangerPage.getByLabel('Sandi', { exact: true }).fill(PASSWORD);
    await strangerPage.getByRole('checkbox').check();
    await strangerPage.getByRole('button', { name: 'Buat akun' }).click();
    await expect(strangerPage.getByRole('heading', { name: 'Halo, Orang Lain' })).toBeVisible({ timeout: 60_000 });
    expect((await stranger.request.get(proofPath)).status()).toBe(404);
    for (const target of [`/akun/pesanan/${code}`, orderUrl]) {
      await strangerPage.goto(target);
      await expect(strangerPage.locator('[data-order-status]')).toHaveCount(0);
      await expect(strangerPage.getByRole('main')).not.toContainText('Paket');
    }
    await stranger.close();
    expect((await page.request.get(proofPath)).status()).toBe(200);

    await card.getByRole('button', { name: 'Setujui' }).click();
    await expect(card).toHaveCount(0, { timeout: 60_000 });
    await admin.goto(`/admin/pesanan/${code}`);
    await expect(admin.locator('[data-order-status="paid"]')).toBeVisible({ timeout: 60_000 });
    await checkLayout(admin, 'admin-detail');
    await admin.goto('/admin/pesanan');
    await expect(admin.getByRole('main').or(admin.locator('[data-admin-shell]')).first()).toContainText(code);
    await adminContext.close();

    await page.reload();
    await expect(page.locator('[data-order-status="paid"]')).toBeVisible({ timeout: 60_000 });
  });
});
