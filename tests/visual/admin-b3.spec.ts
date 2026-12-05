/**
 * CMS lengkap (WP B3). Butuh server `next dev` (mode lokal) dengan akun uji:
 * AUDIT_BASE_URL, ADMIN_TEST_EMAIL, ADMIN_TEST_PASSWORD. Menulis ke database lokal;
 * pakai database sekali pakai. Nilai uji (nomor, harga) sengaja rekaan.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';

const EMAIL = process.env.ADMIN_TEST_EMAIL;
const PASSWORD = process.env.ADMIN_TEST_PASSWORD;
const SHOTS = process.env.ADMIN_SHOT_DIR;

const PAGES = [
  '/admin/konten',
  '/admin/konten/beranda',
  '/admin/konten/teks',
  '/admin/konten/kontak',
  '/admin/konten/faq',
  '/admin/katalog/jasa',
  '/admin/katalog/jasa/rakit-pc-custom',
  '/admin/katalog/paket',
  '/admin/katalog/paket/kss-paket-bronze',
];

test.skip(!EMAIL || !PASSWORD, 'Akun uji tidak diisi');
test.describe.configure({ mode: 'serial' });
test.setTimeout(300_000);

const signIn = async (page: Page) => {
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(EMAIL!);
  await page.locator('input[name="password"]').fill(PASSWORD!);
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).toHaveURL(/\/admin$/, { timeout: 60_000 });
};

const publish = async (page: Page) => {
  await page.getByRole('button', { name: 'Terbitkan' }).click();
  await page.getByRole('button', { name: 'Ya, terbitkan' }).click();
  await expect(page.getByText(/^Terbit \(versi/)).toBeVisible({ timeout: 60_000 });
};

const save = async (page: Page) => {
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(page.getByText(/^Tersimpan/)).toBeVisible({ timeout: 60_000 });
};

/** Muat ulang sampai halaman publik memakai isi baru (revalidasi di latar). */
const eventually = (page: Page, url: string, check: () => Promise<void>) =>
  expect(async () => {
    await page.goto(url);
    await check();
  }).toPass({ timeout: 60_000 });

test('layar admin baru rapi di desktop dan HP', async ({ page }) => {
  await signIn(page);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const target of PAGES) {
      await page.goto(target);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 60_000 });
      await expect(page.locator('main [role="status"].animate-pulse')).toHaveCount(0, { timeout: 60_000 });
      await page.waitForLoadState('networkidle');
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), target).toBeLessThanOrEqual(0);
      expect(await page.locator('.kss-btn-primary:visible').count(), target).toBeLessThanOrEqual(1);
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${target.replace(/\//g, '_').slice(1)}-${width}.png`) });
    }
  }
});

test('kontak, teks, FAQ, dan susunan beranda', async ({ page, browser, baseURL }) => {
  const visitor = await (await browser.newContext({ baseURL })).newPage();
  await signIn(page);

  await page.goto('/admin/konten/kontak');
  await page.getByLabel('Nomor WhatsApp').fill('0800 0000 1111');
  await publish(page);
  await eventually(visitor, '/', async () => {
    await expect(visitor.locator('footer a[href="https://wa.me/6280000001111"]').first()).toBeAttached({ timeout: 2000 });
    await expect(visitor.locator('a[href*="wa.me/6289675437066"]')).toHaveCount(0, { timeout: 2000 });
  });

  await page.goto('/admin/konten/teks');
  await page.getByLabel('Beranda: judul layanan jasa').fill('Judul jasa uji');
  await publish(page);
  await eventually(visitor, '/', () => expect(visitor.locator('#judul-jasa')).toHaveText('Judul jasa uji', { timeout: 2000 }));

  await page.goto('/admin/konten/faq');
  await page.getByLabel('Pertanyaan', { exact: true }).first().fill('Pertanyaan uji CMS?');
  await publish(page);
  await eventually(visitor, '/jasa', () => expect(visitor.getByText('Pertanyaan uji CMS?')).toBeVisible({ timeout: 2000 }));

  await page.goto('/admin/konten/beranda');
  await page.getByRole('checkbox', { name: 'Paket PC' }).uncheck();
  await publish(page);
  await eventually(visitor, '/', async () => {
    await expect(visitor.locator('#judul-paket')).toHaveCount(0, { timeout: 2000 });
    await expect(visitor.locator('#judul-jasa')).toBeAttached({ timeout: 2000 });
  });
  await visitor.context().close();
});

test('harga jasa dan paket', async ({ page, browser, baseURL }) => {
  const visitor = await (await browser.newContext({ baseURL })).newPage();
  const main = () => visitor.locator('#konten');
  await signIn(page);

  await page.goto('/admin/katalog/jasa/rakit-pc-custom');
  await page.getByLabel('Biaya jasa mulai (rupiah)').fill('123.000');
  await save(page);
  await eventually(visitor, '/jasa/rakit-pc-custom', () => expect(main()).toContainText('123.000', { timeout: 2000 }));
  await page.getByLabel('Biaya jasa mulai (rupiah)').fill('');
  await save(page);
  await eventually(visitor, '/jasa/rakit-pc-custom', async () => {
    await expect(main()).toContainText('Tanya harga', { timeout: 2000 });
    await expect(main()).not.toContainText('123.000', { timeout: 2000 });
  });

  await page.goto('/admin/katalog/paket/kss-paket-bronze');
  await page.getByLabel('Harga total manual (opsional)').fill('1.234.000');
  await save(page);
  await eventually(visitor, '/paket-rakitan/kss-paket-bronze', () => expect(main()).toContainText('1.234.000', { timeout: 2000 }));
  await page.getByLabel('Sembunyikan dari situs').check();
  await save(page);
  await eventually(visitor, '/paket-rakitan', () =>
    expect(visitor.locator('a[href="/paket-rakitan/kss-paket-bronze"]')).toHaveCount(0, { timeout: 2000 })
  );
  await visitor.context().close();
});
