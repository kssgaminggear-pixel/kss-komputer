import { expect, test, type Page } from '@playwright/test';

/**
 * Invoice. Alur penuh butuh `next dev` (mode lokal) dengan database `.data` baru:
 *   AUDIT_BASE_URL=http://localhost:3135 INVOICE_E2E=1 ADMIN_PASSWORD=<sama dengan server>
 * Tanpa INVOICE_E2E hanya keadaan mode `off` (`next start`) yang diperiksa.
 */
const LOCAL = Boolean(process.env.INVOICE_E2E);
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? '';
const SHOTS = process.env.INVOICE_SHOT_DIR;
const SIZES = [
  { name: 'hp', width: 390, height: 844 },
  { name: 'desktop', width: 1440, height: 900 },
];
const PASSWORD = 'kuda-biru-lari-pagi';

async function checkLayout(page: Page, name: string) {
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await expect(page.locator('[data-invoice]')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${name} ${size.name}`).toBeLessThanOrEqual(0);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${size.name}.png`, fullPage: true });
  }
}

/** Emulasi cetak: hanya lembar invoice yang tersisa. */
async function checkPrint(page: Page, name: string) {
  await page.setViewportSize({ width: 794, height: 1123 });
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('[data-invoice]')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cetak atau unduh PDF' })).toBeHidden();
  for (const chrome of await page.locator('[data-site-chrome] > *, [data-print-hide], [data-admin-shell] > nav, [data-admin-shell] > aside').all()) {
    await expect(chrome).toBeHidden();
  }
  if (SHOTS) {
    await page.screenshot({ path: `${SHOTS}/${name}-cetak.png`, fullPage: true });
    await page.pdf({ path: `${SHOTS}/${name}.pdf`, preferCSSPageSize: true, printBackground: true });
  }
  await page.emulateMedia({ media: 'screen' });
}

test('mode off: tautan invoice 404', async ({ page }) => {
  test.skip(LOCAL, 'Server lokal: penyimpanan aktif');
  const response = await page.goto('/invoice/AAAAAAAAAAAAAAAAAAAAAA');
  expect(response!.status()).toBe(404);
  await expect(page.locator('[data-invoice]')).toHaveCount(0);
});

test('pesanan lunas, invoice, cetak, tautan publik, cabut', async ({ page, browser, baseURL }) => {
  test.skip(!LOCAL, 'INVOICE_E2E tidak diisi');
  test.setTimeout(300_000);
  const slow = { timeout: 60_000 };

  const adminContext = await browser.newContext({ baseURL, viewport: SIZES[1] });
  const admin = await adminContext.newPage();
  await admin.goto('/admin/login?next=/admin/pengaturan');
  await admin.getByLabel('Password admin lama').fill(ADMIN_PASSWORD);
  await admin.getByLabel('Nama').fill('Pemilik Uji');
  await admin.getByLabel('Email').fill('pemilik@contoh.test');
  await admin.getByLabel('Sandi baru (minimal 10 karakter)').fill(PASSWORD);
  await admin.getByRole('button', { name: 'Buat akun pemilik' }).click();
  await admin.waitForURL(/\/admin\/pengaturan/, slow);
  await expect(admin.getByLabel('Nama penjual')).toHaveValue('', slow);
  await expect(admin.getByLabel('NPWP (opsional)')).toHaveValue('');
  await expect(admin.getByLabel('Catatan kaki invoice (opsional)')).toHaveValue('');
  // Isian uji untuk database lokal sekali pakai; bukan data toko sungguhan.
  await admin.getByLabel('Nama penjual').fill('Penjual Uji');
  await admin.getByLabel('Alamat penjual').fill('Alamat Uji 1');
  await admin.getByLabel('Catatan kaki invoice (opsional)').fill('Faktur pajak');
  await admin.getByRole('button', { name: 'Simpan pengaturan invoice' }).click();
  await expect(admin.getByText('tidak boleh menyebut faktur pajak')).toBeVisible(slow);
  await admin.getByLabel('Catatan kaki invoice (opsional)').fill('Catatan uji.');
  await admin.getByRole('button', { name: 'Simpan pengaturan invoice' }).click();
  await expect(admin.getByText('Pengaturan invoice disimpan')).toBeVisible(slow);
  if (SHOTS) await admin.screenshot({ path: `${SHOTS}/admin-pengaturan.png`, fullPage: true });

  await page.goto('/akun/daftar');
  await page.getByLabel('Nama').fill('Pembeli Uji');
  await page.getByLabel('Nomor WhatsApp').fill(`0813${Date.now().toString().slice(-8)}`);
  await page.getByLabel('Sandi', { exact: true }).fill(PASSWORD);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Buat akun' }).click();
  await expect(page.getByRole('heading', { name: 'Halo, Pembeli Uji' })).toBeVisible(slow);

  await page.goto('/paket-rakitan/kss-paket-silver');
  await page.locator('[data-order-card]').getByRole('button', { name: /ke keranjang$/ }).click();
  await page.getByRole('dialog', { name: 'Keranjang toko' }).getByRole('link', { name: 'Checkout' }).click();
  await expect(page.locator('[data-checkout-total]')).toBeVisible(slow);
  await page.getByRole('button', { name: 'Buat pesanan' }).click();
  await expect(page).toHaveURL(/\/akun\/pesanan\/KSS-/, slow);
  const code = page.url().split('/').pop()!;
  await expect(page.getByRole('link', { name: 'Lihat invoice' })).toHaveCount(0);
  await page.getByRole('radio', { name: 'Simulator (uji coba)' }).check();
  await page.getByRole('button', { name: 'Bayar sekarang' }).click();
  await page.getByRole('button', { name: 'Sukses' }).click(slow);
  await expect(page.locator('[data-order-status="paid"]')).toBeVisible(slow);

  await page.getByRole('link', { name: 'Lihat invoice' }).click();
  await expect(page).toHaveURL(new RegExp(`${code}/invoice$`), slow);
  const number = page.locator('[data-invoice-number]').filter({ visible: true });
  await expect(number).toHaveText(/^INV\/KSS\/\d{4}\/\d{2}\/0001$/, slow);
  const invoiceNumber = (await number.textContent())!;
  await page.reload();
  await expect(page.locator('[data-invoice]')).toContainText('Penjual Uji', slow);
  await expect(page.locator('[data-invoice]')).toContainText('Lunas');
  await expect(page.locator('[data-invoice]')).not.toContainText(/faktur|NPWP/i);
  await checkLayout(page, 'pelanggan');
  await checkPrint(page, 'pelanggan');

  await admin.goto('/admin/invoice');
  await admin.getByRole('link', { name: new RegExp(invoiceNumber) }).click(slow);
  await expect(admin.locator('[data-invoice]')).toBeVisible(slow);
  await admin.getByRole('button', { name: 'Buat tautan', exact: true }).click();
  const link = await admin.getByRole('textbox', { name: 'Tautan publik' }).inputValue(slow);
  await expect(admin.getByRole('link', { name: 'Kirim lewat WhatsApp' })).toHaveAttribute('href', /^https:\/\/wa\.me\/62/);
  await checkLayout(admin, 'admin');
  await checkPrint(admin, 'admin');
  await admin.setViewportSize(SIZES[1]);

  const publicContext = await browser.newContext({ baseURL });
  const visitor = await publicContext.newPage();
  const path = new URL(link).pathname;
  const opened = await visitor.goto(path);
  expect(opened!.status()).toBe(200);
  expect(opened!.headers()['x-robots-tag']).toContain('noindex');
  expect(opened!.headers()['referrer-policy']).toBe('no-referrer');
  await expect(visitor.locator('[data-invoice]')).toContainText(invoiceNumber, slow);
  await expect(visitor.locator('footer')).toBeHidden();
  await expect(visitor.locator('header nav').first()).toBeHidden();
  await checkLayout(visitor, 'publik');
  await checkPrint(visitor, 'publik');

  await admin.getByRole('button', { name: 'Cabut tautan' }).click();
  await expect(admin.getByText('Tautan dicabut.')).toBeVisible(slow);
  const revoked = await visitor.goto(path);
  expect(revoked!.status()).toBe(404);
  await expect(visitor.locator('[data-invoice]')).toHaveCount(0);
  if (SHOTS) await visitor.screenshot({ path: `${SHOTS}/publik-dicabut.png` });
  expect((await visitor.goto('/invoice/salah'))!.status()).toBe(404);

  // Tanpa sesi, halaman admin dan pelanggan tidak terbuka.
  await visitor.goto('/admin/invoice');
  await expect(visitor).toHaveURL(/\/admin\/login/, slow);
  await visitor.goto(`/akun/pesanan/${code}/invoice`);
  await expect(visitor).toHaveURL(/\/akun\/masuk/, slow);

  await publicContext.close();
  await adminContext.close();
});
