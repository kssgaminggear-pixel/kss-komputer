import { expect, test, type Page } from '@playwright/test';

const phone = async (page: Page, path: string) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(path, { waitUntil: 'networkidle' });
};
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test('HP: Beranda tidak lebih dari 7.000 px dan alur kerja bisa digeser', async ({ page }) => {
  await phone(page, '/');
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(7000);
  const rail = page.getByRole('list', { name: 'Langkah pengerjaan' });
  expect(await rail.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  await rail.focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => rail.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test('HP: layar pertama Toko sudah memuat dua kartu barang dan banner di bawahnya', async ({ page }) => {
  await phone(page, '/toko');
  const cards = page.locator('main article:visible');
  // Nama kartu kedua berada di atas menu bawah.
  const name = await cards.nth(1).locator('h3').boundingBox();
  expect(name!.y + name!.height).toBeLessThan(844 - 56);
  const banner = await page.getByRole('region', { name: 'Promo toko' }).boundingBox();
  expect(banner!.y).toBeGreaterThan(name!.y);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test('kartu produk: tautan Tokopedia ringkas dan ikon keranjang, target 44 px, kartu bisa diklik', async ({ page }) => {
  for (const path of ['/', '/toko']) {
    await phone(page, path);
    const card = page.locator('main article:visible', { has: page.locator('[data-tokopedia]') }).first();
    // Diukur saat kartu sudah tegak; kartu yang baru masuk layar masih miring (kedalaman saat digulir).
    await card.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const tokopedia = card.locator('[data-tokopedia]');
    await expect.poll(async () => (await tokopedia.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expect(tokopedia).toHaveCount(1);
    await expect(card.locator('.kss-btn-tokopedia')).toHaveCount(0);
    const cart = await card.getByRole('button', { name: /ke keranjang$/ }).boundingBox();
    expect(cart!.height).toBeGreaterThanOrEqual(44);
    expect(cart!.width).toBeGreaterThanOrEqual(44);
    // Teks Tokopedia utuh, tidak terpotong.
    expect(await tokopedia.evaluate((el) => el.scrollWidth > el.clientWidth), path).toBe(false);
    // Seluruh kartu menuju halaman detail (tautan nama diregangkan).
    const area = await card.boundingBox();
    const hit = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('a')?.getAttribute('href') ?? '', {
      x: area!.x + area!.width / 2,
      y: area!.y + area!.height / 4,
    });
    expect(hit, path).toMatch(/^\/toko\//);
  }
});
