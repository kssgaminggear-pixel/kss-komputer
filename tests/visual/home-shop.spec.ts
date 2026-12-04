import { expect, test, type Page } from '@playwright/test';

const shop = (page: Page) => page.locator('#toko-kss');

test('toko Beranda: delapan produk terlaris, tanpa paket, gambar termuat', async ({ page }) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/', { waitUntil: 'networkidle' });
    // Paket punya bab sendiri (diperiksa di home-v4.spec.ts); di HP produk berupa rak geser.
    await expect(shop(page).locator('article')).toHaveCount(8);
    await expect(shop(page).locator('a[href^="/paket-rakitan/"]')).toHaveCount(0);

    for (const image of await shop(page).locator('img:visible').all()) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  }
});

test('toko Beranda: pencarian membuka /toko dengan kata kunci', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const input = shop(page).getByRole('searchbox');
  await input.fill('monitor');
  await input.press('Enter');
  await expect(page).toHaveURL(/\/toko\?q=monitor/);
});

test('toko Beranda: tombol keranjang menambah produk', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const button = shop(page).getByRole('button', { name: /^Tambah .* ke keranjang$/ }).and(page.locator(':enabled')).first();
  await button.click();
  await expect(button).toContainText('Ditambahkan');
});
