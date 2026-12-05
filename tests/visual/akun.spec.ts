import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

/**
 * Akun pelanggan. Alur penuh butuh `next dev` (mode lokal) dan menulis ke database lokal:
 *   AUDIT_BASE_URL=http://localhost:3133 AKUN_E2E=1
 * Alur tautan dari admin juga butuh ADMIN_PASSWORD (sama dengan milik server) pada database tanpa admin.
 * Tanpa AKUN_E2E, hanya keadaan mode `off` (`next start`) yang diperiksa.
 */
const LOCAL = Boolean(process.env.AKUN_E2E);
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const SHOTS = process.env.AKUN_SHOT_DIR;
const SIZES = [
  { name: 'hp', width: 390, height: 844 },
  { name: 'tablet', width: 1024, height: 768 },
  { name: 'desktop', width: 1440, height: 900 },
];

const stamp = Date.now().toString().slice(-8);
const PHONE = `0812${stamp}`;
const EMAIL = `uji${stamp}@contoh.test`;
const PASSWORD = 'kuda-biru-lari-pagi';
const SECOND = 'gajah-hijau-tidur-siang';
const THIRD = 'ikan-merah-renang-malam';

async function checkLayout(page: Page, name: string) {
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await expect(page.locator('main h1, main p').first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${name} ${size.name}`).toBeLessThanOrEqual(0);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${size.name}.png` });
  }
}

async function login(page: Page, identifier: string, password: string) {
  await page.goto('/akun/masuk');
  await page.getByLabel('Nomor WhatsApp atau email').fill(identifier);
  await page.getByLabel('Sandi', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
}

async function setPassword(page: Page, link: string, password: string) {
  await page.goto(new URL(link).pathname);
  await page.getByLabel('Sandi baru', { exact: true }).fill(password);
  await page.getByLabel('Ulangi sandi baru').fill(password);
  await page.getByRole('button', { name: 'Simpan sandi' }).click();
}

function outboxLink(recipient: string): string | null {
  const dir = path.join(process.cwd(), '.data', 'outbox');
  let files: string[] = [];
  try {
    files = readdirSync(dir).sort().reverse();
  } catch {
    return null;
  }
  for (const file of files) {
    const text = readFileSync(path.join(dir, file), 'utf8');
    if (text.includes(recipient)) return text.match(/https?:\/\/\S+\/akun\/atur-sandi\/\S+/)?.[0] ?? null;
  }
  return null;
}

test('mode off: akun segera hadir dan tombol masuk disembunyikan', async ({ page }) => {
  test.skip(LOCAL, 'Server lokal: akun aktif');
  for (const target of ['/akun', '/akun/masuk', '/akun/daftar', '/akun/lupa-sandi']) {
    await page.goto(target);
    await expect(page.getByRole('heading', { name: 'Akun segera hadir' })).toBeVisible();
    await expect(page.locator('main form')).toHaveCount(0);
  }
  await checkLayout(page, 'off');
  await page.goto('/');
  await expect(page.locator('a[href^="/akun"]')).toHaveCount(0);
});

test.describe('mode lokal', () => {
  test.skip(!LOCAL, 'AKUN_E2E tidak diisi');
  test.describe.configure({ mode: 'serial' });

  test('daftar, ekspor, keluar, dan masuk lagi', async ({ page }) => {
    await page.goto('/akun/profil');
    await expect(page).toHaveURL(/\/akun\/masuk\?next=%2Fakun%2Fprofil/);

    await page.goto('/akun/daftar');
    await checkLayout(page, 'daftar');
    await page.getByLabel('Nama').fill('Pelanggan Uji');
    await page.getByLabel('Nomor WhatsApp').fill(PHONE);
    await page.getByLabel('Email (opsional)').fill(EMAIL);
    await page.getByLabel('Sandi', { exact: true }).fill(PASSWORD);
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Buat akun' }).click();
    await expect(page.getByRole('heading', { name: 'Halo, Pelanggan Uji' })).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('[data-account-slot]')).toHaveAttribute('aria-label', 'Akun Pelanggan Uji');
    await expect
      .poll(() => page.locator('main img').first().evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
    await checkLayout(page, 'ringkasan');

    await page.goto('/akun/pesanan');
    await expect(page.getByText('Belum ada pesanan')).toBeVisible();

    await page.goto('/akun/profil');
    await checkLayout(page, 'profil');
    const download = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Unduh data' }).click();
    const data = readFileSync(await (await download).path(), 'utf8');
    expect(JSON.parse(data).profile.email).toBe(EMAIL);
    expect(data).not.toMatch(/passwordHash|tokenHash|scrypt/);

    await page.getByRole('button', { name: 'Keluar' }).click();
    await expect(page).toHaveURL(/\/akun\/masuk/);
    expect((await page.request.get('/akun/profil/unduh', { maxRedirects: 0 })).status()).not.toBe(200);

    await login(page, PHONE, 'sandi-yang-salah');
    await expect(page.getByRole('main').getByRole('alert')).toHaveText('Nomor/email atau sandi salah.');
    await login(page, PHONE, PASSWORD);
    await expect(page.getByRole('heading', { name: 'Halo, Pelanggan Uji' })).toBeVisible();
  });

  test('lupa sandi lewat kotak keluar lokal', async ({ page }) => {
    await page.goto('/akun/lupa-sandi');
    await page.getByLabel('Nomor WhatsApp atau email').fill(EMAIL);
    await page.getByRole('button', { name: 'Minta tautan' }).click();
    await expect(page.getByRole('main').getByRole('status').filter({ hasText: 'Hubungi admin' })).toBeVisible();
    await expect.poll(() => outboxLink(EMAIL)).not.toBeNull();
    const link = outboxLink(EMAIL)!;

    await setPassword(page, link, SECOND);
    await expect(page).toHaveURL(/\/akun\/masuk\?sandi=baru/);
    await setPassword(page, link, THIRD);
    await expect(page.getByRole('main').getByRole('alert')).toContainText('sudah dipakai atau kedaluwarsa');
    await login(page, EMAIL, SECOND);
    await expect(page.getByRole('heading', { name: 'Halo, Pelanggan Uji' })).toBeVisible();
  });

  test('tautan atur sandi dari admin', async ({ page, browser, baseURL }) => {
    test.skip(!ADMIN_PASSWORD, 'ADMIN_PASSWORD tidak diisi');
    const adminContext = await browser.newContext({ baseURL });
    const admin = await adminContext.newPage();
    await admin.goto('/admin/login?next=/admin/pelanggan');
    await admin.getByLabel('Password admin lama').fill(ADMIN_PASSWORD!);
    await admin.getByLabel('Nama').fill('Pemilik Uji');
    await admin.getByLabel('Email').fill('pemilik@contoh.test');
    await admin.getByLabel('Sandi baru (minimal 10 karakter)').fill(PASSWORD);
    await admin.getByRole('button', { name: 'Buat akun pemilik' }).click();
    await admin.waitForURL(/\/admin\/pelanggan/);
    await admin.getByLabel('Nomor WhatsApp atau email pelanggan').fill(PHONE);
    await admin.getByRole('button', { name: 'Buat tautan atur sandi' }).click();
    const link = await admin.getByLabel('Tautan untuk Pelanggan Uji').inputValue();
    await expect(admin.getByRole('link', { name: 'Kirim lewat WhatsApp' })).toHaveAttribute('href', /wa\.me\/62812/);
    await adminContext.close();

    await setPassword(page, link, THIRD);
    await expect(page).toHaveURL(/\/akun\/masuk\?sandi=baru/);
    await login(page, PHONE, THIRD);
    await expect(page.getByRole('heading', { name: 'Halo, Pelanggan Uji' })).toBeVisible();
  });

  test('hapus akun', async ({ page }) => {
    const password = ADMIN_PASSWORD ? THIRD : SECOND;
    await login(page, PHONE, password);
    await expect(page.getByRole('heading', { name: 'Halo, Pelanggan Uji' })).toBeVisible();
    await page.goto('/akun/profil');
    await page.getByText('Hapus akun', { exact: true }).click();
    await page.getByLabel('Sandi saat ini').fill(password);
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Hapus akun saya' }).click();
    await expect(page).toHaveURL(/akun=dihapus/);
    await login(page, PHONE, password);
    await expect(page.getByRole('main').getByRole('alert')).toHaveText('Nomor/email atau sandi salah.');
  });
});
