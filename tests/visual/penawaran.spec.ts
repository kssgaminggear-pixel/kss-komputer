import { expect, test, type Page } from '@playwright/test';

/**
 * Penawaran. Alur penuh butuh `next dev` (mode lokal) dengan database `.data` baru:
 *   AUDIT_BASE_URL=http://localhost:3133 QUOTE_E2E=1 ADMIN_PASSWORD=<sama dengan server>
 * Tanpa QUOTE_E2E hanya keadaan mode `off` (`next start`) yang diperiksa.
 */
const LOCAL = Boolean(process.env.QUOTE_E2E);
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? '';
const SHOTS = process.env.QUOTE_SHOT_DIR;
const PASSWORD = 'kuda-biru-lari-pagi';
const slow = { timeout: 60_000 };

/** Dari halaman kosong, supaya goto ke alamat yang sama tetap menghasilkan respons. */
async function open(page: Page, path: string) {
  await page.goto('about:blank');
  return page.goto(path);
}
const SIZES = [
  { name: 'hp', width: 390, height: 844 },
  { name: 'desktop', width: 1440, height: 900 },
];

async function noOverflow(page: Page, name: string) {
  for (const size of SIZES) {
    await page.setViewportSize(size);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${name} ${size.name}`).toBeLessThanOrEqual(0);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${size.name}.png`, fullPage: true });
  }
}

async function newQuote(admin: Page, components: string) {
  await admin.goto('/admin/penawaran/baru');
  await admin.getByLabel('Nama pelanggan').fill('Budi Santoso');
  await admin.getByLabel('Nomor WhatsApp').fill('081277776666');
  await admin.getByLabel('Jenis').selectOption('custom');
  await admin.getByLabel('Nama rakitan').fill('Rakitan kantor');
  await admin.getByLabel('Total rakitan (rupiah)').fill('7500000');
  await admin.getByLabel('Daftar komponen (satu per baris)').fill(components);
  await admin.getByRole('button', { name: 'Simpan sebagai draf' }).click();
}

test('mode off: tautan penawaran 404', async ({ page }) => {
  test.skip(LOCAL, 'Server lokal: penyimpanan aktif');
  for (const path of ['/penawaran/PNW-AAAA-BBBB', '/penawaran/salah']) {
    const response = await page.goto(path);
    expect(response!.status()).toBe(404);
    await expect(page.locator('[data-quote-public]')).toHaveCount(0);
  }
});

test('buat, kirim, lihat, setujui jadi pesanan, cabut', async ({ page, browser, baseURL }) => {
  test.skip(!LOCAL, 'QUOTE_E2E tidak diisi');
  test.setTimeout(300_000);

  const adminContext = await browser.newContext({ baseURL, viewport: SIZES[1] });
  const admin = await adminContext.newPage();
  await admin.goto('/admin/login?next=/admin/penawaran');
  await admin.getByLabel('Password admin lama').fill(ADMIN_PASSWORD);
  await admin.getByLabel('Nama').fill('Pemilik Uji');
  await admin.getByLabel('Email').fill('pemilik@contoh.test');
  await admin.getByLabel('Sandi baru (minimal 10 karakter)').fill(PASSWORD);
  await admin.getByRole('button', { name: 'Buat akun pemilik' }).click();
  await admin.waitForURL(/\/admin\/penawaran/, slow);
  await expect(admin.getByText('Belum ada penawaran')).toBeVisible(slow);

  // Harga part dalam daftar komponen ditolak.
  await newQuote(admin, 'Ryzen 5 7600\nRAM 16GB Rp 800.000');
  await expect(admin.getByText('tidak boleh memuat harga')).toBeVisible(slow);

  await newQuote(admin, 'Ryzen 5 7600\nRAM 16GB DDR5 6000MHz\nSSD 1TB NVMe');
  await expect(admin).toHaveURL(/\/admin\/penawaran\/PNW-/, slow);
  const code = admin.url().split('/').pop()!;
  await expect(admin.locator('[data-quote-status="draft"]')).toBeVisible();
  if (SHOTS) await admin.screenshot({ path: `${SHOTS}/admin-detail-draf.png`, fullPage: true });

  const visitorContext = await browser.newContext({ baseURL, viewport: SIZES[1] });
  const visitor = await visitorContext.newPage();
  expect((await open(visitor, `/penawaran/${code}`))!.status()).toBe(404);

  await admin.getByRole('button', { name: 'Tandai terkirim' }).click();
  await expect(admin.getByText('Ditandai terkirim.')).toBeVisible(slow);
  const link = await admin.getByRole('textbox', { name: 'Tautan penawaran' }).inputValue(slow);
  await expect(admin.getByRole('link', { name: 'Kirim lewat WhatsApp' })).toHaveAttribute('href', /^https:\/\/wa\.me\/6281277776666/);

  // Pengunjung tanpa akun: bisa melihat, tidak bisa menyetujui; tanpa nomor lengkap dan harga part.
  const path = new URL(link).pathname;
  const opened = await open(visitor, path);
  expect(opened!.status()).toBe(200);
  expect(opened!.headers()['x-robots-tag']).toContain('noindex');
  expect(opened!.headers()['referrer-policy']).toBe('no-referrer');
  const body = visitor.locator('[data-quote-public]');
  await expect(body).toBeVisible(slow);
  await expect(body).toContainText('Rakitan kantor');
  await expect(body).toContainText('Ryzen 5 7600');
  await expect(body).toContainText('••••6666');
  await expect(body).not.toContainText('081277776666');
  // Hanya dua nominal: total baris dan total penawaran.
  expect(((await body.innerText()).match(/Rp\s?\d/g) ?? []).length).toBe(2);
  await expect(visitor.getByRole('link', { name: 'Masuk untuk menyetujui' })).toBeVisible();
  await expect(visitor.getByRole('button', { name: 'Setujui' })).toHaveCount(0);
  await noOverflow(visitor, 'publik');

  // Pelanggan masuk menyetujui; pesanan source quote, persetujuan ulang tidak membuat pesanan lagi.
  await expect(visitor.getByRole('link', { name: 'Masuk untuk menyetujui' })).toHaveAttribute('href', /\/akun\/masuk\?next=%2Fpenawaran%2FPNW-/);
  await page.goto('/akun/daftar');
  await page.getByLabel('Nama').fill('Pembeli Uji');
  await page.getByLabel('Nomor WhatsApp').fill(`0813${Date.now().toString().slice(-8)}`);
  await page.getByLabel('Sandi', { exact: true }).fill(PASSWORD);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Buat akun' }).click();
  await expect(page.getByRole('heading', { name: 'Halo, Pembeli Uji' })).toBeVisible(slow);
  await page.goto(path);
  await expect(page.getByRole('button', { name: 'Setujui' })).toBeVisible(slow);
  await page.getByRole('button', { name: 'Setujui' }).click();
  await expect(page).toHaveURL(/\/akun\/pesanan\/KSS-/, slow);
  await expect(page.locator('[data-order-status="awaiting_payment"]')).toBeVisible(slow);
  await expect(page.getByText('Rakitan kantor').first()).toBeVisible();
  // Rute sebelumnya tetap ada (tersembunyi) di DOM; periksa hanya baris pesanan yang terlihat.
  await expect(page.locator('li:visible', { hasText: 'Rakitan kantor' })).not.toContainText('Ryzen');
  await page.goto(path);
  await expect(page.locator('[data-quote-closed]')).toContainText('sudah disetujui');
  await expect(page.getByRole('button', { name: 'Setujui' })).toHaveCount(0);

  await admin.reload();
  await expect(admin.locator('[data-quote-status="accepted"]')).toBeVisible(slow);
  await expect(admin.getByRole('link', { name: /^KSS-/ })).toBeVisible();
  await admin.goto('/admin/penawaran?status=accepted');
  await expect(admin.getByRole('link', { name: new RegExp(code) })).toBeVisible();
  await noOverflow(admin, 'admin-daftar');

  // Penawaran lain: dicabut admin, tautan jadi 404.
  await newQuote(admin, 'Ryzen 5 7600\nSSD 1TB NVMe');
  await expect(admin).toHaveURL(/\/admin\/penawaran\/PNW-/, slow);
  const second = admin.url().split('/').pop()!;
  await admin.getByRole('button', { name: 'Tandai terkirim' }).click();
  await expect(admin.getByText('Ditandai terkirim.')).toBeVisible(slow);
  expect((await open(visitor, `/penawaran/${second}`))!.status()).toBe(200);
  await admin.getByRole('button', { name: 'Cabut tautan' }).click();
  await expect(admin.getByText('Tautan dicabut.')).toBeVisible(slow);
  expect((await open(visitor, `/penawaran/${second}`))!.status()).toBe(404);
  expect((await open(visitor, '/penawaran/salah'))!.status()).toBe(404);

  // Tanpa sesi, halaman admin tidak terbuka.
  const anon = await browser.newContext({ baseURL });
  const guest = await anon.newPage();
  await guest.goto('/admin/penawaran');
  await expect(guest).toHaveURL(/\/admin\/login/, slow);

  await anon.close();
  await visitorContext.close();
  await adminContext.close();
});
