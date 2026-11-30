import { expect, test, type Page } from '@playwright/test';

const PATH = '/paket-rakitan/kss-esports-champion-1080p';
// Halaman sebelumnya bisa tetap ada (tersembunyi) di DOM.
const isi = (page: Page) => page.locator('[data-isi-paket]:visible');
const stage = (page: Page) => isi(page).locator('[data-bedah-stage]');

test('isi paket: memilih bagian menyorot model, tanpa harga', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto(PATH, { waitUntil: 'networkidle' });
  await stage(page).scrollIntoViewIfNeeded();
  await expect(stage(page)).toHaveAttribute('data-state', '3d', { timeout: 20_000 });
  await expect(page.locator('[data-bedah-stage] canvas:visible')).toHaveCount(1);

  const gpu = isi(page).getByRole('button', { name: 'Kartu grafis', exact: true });
  await gpu.click();
  await expect(gpu).toHaveAttribute('aria-pressed', 'true');
  await expect(stage(page)).toHaveAttribute('data-focus', 'gpu');
  await expect(isi(page)).toContainText(/Kartu grafis: .+/);
  await expect(isi(page)).not.toContainText(/Rp|harga/i);
  await gpu.click();
  await expect(stage(page)).not.toHaveAttribute('data-focus', /.+/);

  // Baris "Ubah spesifikasi" ikut menyorot bagian yang sama saat difokus dengan keyboard.
  const group = page.locator('[data-upgrade-group]:visible summary').first();
  await group.focus();
  await expect(stage(page)).toHaveAttribute('data-focus', /.+/);
  expect(errors).toEqual([]);
});

test('isi paket: gerak dikurangi memakai gambar cadangan', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(PATH, { waitUntil: 'networkidle' });
  await stage(page).scrollIntoViewIfNeeded();
  const poster = stage(page).locator('img');
  await expect.poll(() => poster.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  await expect(isi(page).locator('canvas')).toHaveCount(0);
  await isi(page).getByRole('button', { name: 'Memori RAM', exact: true }).click();
  await expect(isi(page)).toContainText(/Memori RAM: .+/);
});

test('detail paket: foto tidak diperbesar, tanpa klaim berlebihan, tidak melebar', async ({ page }) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
    { width: 320, height: 640 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto(PATH, { waitUntil: 'networkidle' });
    const box = await page.locator('[data-paket-foto]:visible img').boundingBox();
    expect(box!.width).toBeLessThanOrEqual(241);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  }
  for (const slug of ['kss-office-cashier-hemat', 'kss-valhalla-ultimate-4k-sultan']) {
    await page.goto(`/paket-rakitan/${slug}`, { waitUntil: 'networkidle' });
    await expect(page.locator('main')).not.toContainText(
      /terbaik dunia|nomor satu|terkencang|tanpa kompromi|3 detik|Astrindo\/EMD/i
    );
  }
});
