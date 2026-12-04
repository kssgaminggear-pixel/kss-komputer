import { expect, test } from '@playwright/test';

test('toko V4: rak etalase bergambar dan banner di atas kotak cari (desktop)', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/toko', { waitUntil: 'networkidle' });
  const photo = page.locator('nav[aria-label="Etalase toko"] img').first();
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  const banner = await page.getByRole('region', { name: 'Promo toko' }).boundingBox();
  const search = await page.getByRole('searchbox', { name: 'Cari di toko KSS Komputer' }).boundingBox();
  expect(banner!.y).toBeLessThan(search!.y);
});

test('toko V4 di HP: filter ada di laci bawah', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/toko', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Filter', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Filter' });
  await sheet.getByRole('button', { name: 'Paket PC', exact: true }).click();
  await expect(page).toHaveURL(/jenis=paket/);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(page.locator('main article:visible')).toHaveCount(6);
});

test('produk V4: satu aksi orange, lightbox, dan bar beli di HP', async ({ page, request }) => {
  const list: Array<{ slug: string; stock: string }> = await (await request.get('/api/toko-index')).json();
  const { slug } = list.find((item) => item.stock === 'ready')!;
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(`/toko/${slug}`, { waitUntil: 'networkidle' });
    await expect(page.locator('main .kss-btn-primary:visible')).toHaveCount(1);
    const photo = page.locator('main [data-gallery-main]:visible img');
    await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  }
  await expect(page.locator('[data-action-bar]')).toBeVisible();
  await page.locator('main [data-gallery-main]:visible').click();
  await expect(page.getByRole('dialog', { name: 'Foto diperbesar' })).toBeVisible();
  await page.getByRole('button', { name: 'Tutup foto' }).click();
});
