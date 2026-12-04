/**
 * Alur admin. Bagian tanpa sesi selalu jalan. Alur ubah-terbitkan butuh server `next dev`
 * (mode lokal) dengan akun uji: set AUDIT_BASE_URL, ADMIN_TEST_EMAIL, ADMIN_TEST_PASSWORD.
 * Cek baca saja mode `off` butuh `next start` dan ADMIN_TEST_SHARED = ADMIN_PASSWORD server uji.
 * Alur ini menulis ke database lokal; pakai database sekali pakai.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';

const EMAIL = process.env.ADMIN_TEST_EMAIL;
const PASSWORD = process.env.ADMIN_TEST_PASSWORD;
const SHARED = process.env.ADMIN_TEST_SHARED;
const SHOTS = process.env.ADMIN_SHOT_DIR;

const PAGES = ['/admin', '/admin/konten', '/admin/konten/hero', '/admin/konten/banner', '/admin/konten/pengumuman', '/admin/media'];

const shot = async (page: Page, name: string) => {
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
};

const orangeButtons = (page: Page) => page.locator('.kss-btn-primary:visible').count();

const noOverflow = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

test('tanpa sesi semua halaman admin dialihkan dan API ditolak', async ({ page, request }) => {
  // Produksi tanpa env admin menutup area ini dengan 503.
  const probe = await request.get('/admin', { maxRedirects: 0 });
  test.skip(probe.status() === 503, 'Admin belum dikonfigurasi di server ini');
  for (const target of PAGES) {
    await page.goto(target);
    await expect(page).toHaveURL(/\/admin\/login/);
  }
  expect((await request.get('/api/admin/preview?to=/', { maxRedirects: 0 })).status()).toBe(401);
  expect((await request.post('/api/admin/media', { multipart: { alt: 'x' } })).status()).toBe(401);
  expect((await request.get('/api/media/2026/12/tidak-ada.webp')).status()).toBe(404);
});

test('mode off: editor baca saja dengan penjelasan', async ({ page }) => {
  test.skip(!SHARED, 'ADMIN_TEST_SHARED tidak diisi');
  await page.goto('/admin/login');
  await page.locator('input[name="password"]').fill(SHARED!);
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).toHaveURL(/\/admin$/);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/admin/konten/hero');
    await expect(page.locator('[data-readonly-notice]')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Terbitkan' })).toBeDisabled();
    await expect(page.getByLabel('Judul', { exact: true })).toBeDisabled();
    await noOverflow(page);
    await shot(page, `off-hero-${width}`);
  }
});

test.describe('alur lokal', () => {
  test.skip(!EMAIL || !PASSWORD, 'Akun uji tidak diisi');
  test.describe.configure({ mode: 'serial' });
  test.setTimeout(240_000);

  const signIn = async (page: Page) => {
    await page.goto('/admin/login');
    await page.getByLabel('Email').fill(EMAIL!);
    await page.locator('input[name="password"]').fill(PASSWORD!);
    await page.getByRole('button', { name: 'Masuk' }).click();
    await expect(page).toHaveURL(/\/admin$/);
  };

  test('ganti judul dan gambar slide, pratinjau, terbitkan', async ({ page, browser, baseURL }) => {
    const title = `Judul uji ${Date.now() % 100000}`;
    const visitor = await (await browser.newContext({ baseURL })).newPage();
    const visitorTitle = () => visitor.locator('#hero-slide-0 h2');

    await visitor.goto('/');
    const before = await visitorTitle().innerText();

    await page.setViewportSize({ width: 1440, height: 900 });
    await signIn(page);
    await page.goto('/admin/konten/hero');
    await page.getByLabel('Judul', { exact: true }).fill(title);

    await page.getByRole('button', { name: 'Ganti gambar' }).click();
    const dialog = page.getByRole('dialog', { name: 'Ganti gambar' });
    await dialog.getByRole('tab', { name: 'Unggah baru' }).click();
    await dialog.locator('input[type="file"]').setInputFiles('public/images/ilustrasi/ilu-konsultasi-v1.webp');
    await dialog.getByLabel(/Teks alternatif/).fill('Ilustrasi uji unggahan');
    await dialog.getByLabel('Jenis gambar').selectOption('ai');
    await shot(page, 'unggah-1440');
    await dialog.getByRole('button', { name: 'Unggah gambar' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByLabel('Teks alternatif gambar')).toHaveValue('Ilustrasi uji unggahan');
    expect(await orangeButtons(page)).toBe(1);

    await page.getByRole('button', { name: 'Pratinjau' }).click();
    await expect(page.locator('[data-preview-bar]')).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('#hero-slide-0 h2')).toHaveText(title);
    const heroImage = page.locator('#hero-slide-0 img').first();
    await expect(heroImage).toHaveAttribute('src', /api%2Fmedia/);
    await expect.poll(() => heroImage.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await expect(page.locator('#hero-slide-0 video')).toHaveCount(0);
    await expect(page.locator('#hero-slide-0 h2')).toBeVisible();
    await shot(page, 'pratinjau-1440');

    await visitor.reload();
    await expect(visitorTitle()).toHaveText(before);

    await page.getByRole('button', { name: 'Keluar' }).click();
    await expect(page).toHaveURL(/\/admin\/konten$/);

    await page.goto('/admin/konten/hero');
    await expect(page.getByLabel('Judul', { exact: true })).toHaveValue(title);
    await expect(page.locator('[data-publish-bar]')).toContainText('Draf belum terbit');
    await expect(page.getByLabel('Judul', { exact: true })).toBeVisible();
    await page.waitForLoadState('networkidle');
    await shot(page, 'editor-hero-1440');
    await page.getByRole('button', { name: 'Terbitkan' }).click();
    await page.getByRole('button', { name: 'Ya, terbitkan' }).click();
    await expect(page.getByText(/^Terbit \(versi/)).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('[data-publish-bar]')).toContainText('Sudah terbit');

    await expect
      .poll(async () => {
        await visitor.reload();
        return visitorTitle().innerText();
      })
      .toBe(title);
    await expect(visitor.locator('[data-preview-bar]')).toHaveCount(0);
    await expect(visitor.locator('#hero-slide-0 img').first()).toHaveAttribute('src', /api%2Fmedia/);
    await visitor.context().close();
  });

  test('pengumuman dan banner tampil setelah terbit', async ({ page, browser, baseURL }) => {
    const text = `Pengumuman uji ${Date.now() % 100000}`;
    await signIn(page);
    await page.goto('/admin/konten/pengumuman');
    await page.getByLabel('Tampilkan pengumuman di atas situs').check();
    await page.getByLabel('Teks pengumuman').fill(text);
    await page.getByRole('button', { name: 'Terbitkan' }).click();
    await page.getByRole('button', { name: 'Ya, terbitkan' }).click();
    await expect(page.getByText(/^Terbit \(versi/)).toBeVisible({ timeout: 60_000 });

    await page.goto('/admin/konten/banner');
    await page.getByRole('button', { name: 'Tambah banner' }).click();
    const dialog = page.getByRole('dialog', { name: 'Tambah banner' });
    await dialog.getByRole('tab', { name: 'Bawaan situs' }).click();
    await dialog.getByRole('button', { name: /Ilustrasi catatan kebutuhan/ }).first().click();
    await page.getByLabel('Nama banner (hanya terlihat di admin)').fill('Banner uji');
    await page.getByRole('button', { name: 'Terbitkan' }).click();
    await page.getByRole('button', { name: 'Ya, terbitkan' }).click();
    await expect(page.getByText(/^Terbit \(versi/)).toBeVisible({ timeout: 60_000 });

    const visitor = await (await browser.newContext({ baseURL })).newPage();
    await visitor.goto('/');
    await expect(visitor.locator('[data-announcement]')).toContainText(text);
    await expect(visitor.locator('#toko-kss img[alt^="Ilustrasi catatan"]')).toHaveCount(1);
    await visitor.getByRole('button', { name: 'Tutup pengumuman' }).click();
    await expect(visitor.locator('[data-announcement]')).toHaveCount(0);
    await visitor.goto('/toko');
    await expect(visitor.getByRole('region', { name: 'Promo toko' }).locator('img[alt^="Ilustrasi catatan"]')).toHaveCount(1);
    await visitor.context().close();
  });

  test('tiap layar admin rapi di desktop dan HP', async ({ page }) => {
    await signIn(page);
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      for (const target of PAGES) {
        await page.goto(target);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 60_000 });
        await expect(page.locator('[aria-label="Memuat"]:visible')).toHaveCount(0);
        await expect(page.locator('main [role="status"].animate-pulse')).toHaveCount(0);
        await page.waitForLoadState('networkidle');
        await noOverflow(page);
        expect(await orangeButtons(page), `${target} ${width}`).toBeLessThanOrEqual(1);
        // Navbar publik tidak ikut di area admin.
        await expect(page.locator('footer:visible')).toHaveCount(0);
        await shot(page, `${target.replace(/\//g, '_').slice(1)}-${width}`);
      }
    }
    await page.goto('/admin/konten/hero');
    await page.getByRole('tab', { name: 'Lihat contoh' }).click();
    await expect(page.getByRole('button', { name: 'HP', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await shot(page, 'hero-contoh-390');
    await page.getByRole('button', { name: 'Lainnya' }).click();
    await shot(page, 'menu-390');
  });
});
