import { expect, test } from '@playwright/test';

const rupiah = (text: string) => Number(text.replace(/\D/g, ''));

test('daftar paket: kartu foto 4:3 dengan satu tombol, tanpa tabel komponen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const response = await page.goto('/paket-rakitan', { waitUntil: 'networkidle' });
  expect(await response!.text(), 'rincian komponen tidak ikut terkirim').not.toMatch(/\\?"parts\\?"/);

  const cards = page.locator('main article:visible');
  await expect(cards).toHaveCount(6);
  for (const card of await cards.all()) {
    await expect(card.locator('a, button')).toHaveCount(1);
    await expect(card).toContainText('Total paket');
    await expect(card).toContainText('Lihat detail');
  }
  await expect(page.locator('main dl:visible, main .kss-btn-tokopedia:visible')).toHaveCount(0);
  await expect(page.locator('main .kss-btn-primary:visible')).toHaveCount(1);

  const photo = cards.first().locator('img');
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('main [data-media-fallback]:visible'), 'tidak ada kartu tanpa foto').toHaveCount(0);
  const frame = await cards.first().locator('a > span').first().boundingBox();
  expect(frame!.width / frame!.height).toBeCloseTo(4 / 3, 1);
});

test('daftar paket: filter dan urutan tetap bekerja', async ({ page }) => {
  await page.goto('/paket-rakitan', { waitUntil: 'networkidle' });
  const cards = page.locator('main article:visible');
  const prices = async () => (await cards.locator('.kss-price').allInnerTexts()).map(rupiah);

  // Filter budget berupa chip (urutan: semua, <7, 7-12, 12-20, >20 juta).
  const budget = page.getByRole('list', { name: 'Budget' }).getByRole('button');
  await budget.nth(1).click();
  await expect(cards).toHaveCount(1);
  await page.getByRole('button', { name: 'Reset filter' }).first().click();
  await expect(cards).toHaveCount(6);

  await page.getByLabel('Urutkan').selectOption('price-asc');
  const ascending = await prices();
  expect(ascending).toEqual([...ascending].sort((a, b) => a - b));

  await budget.nth(4).click();
  await expect.poll(async () => (await prices()).every((price) => price > 20_000_000)).toBe(true);
});

test('daftar paket di HP: tidak melebar dan filter tidak menempel menutupi kartu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/paket-rakitan', { waitUntil: 'networkidle' });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const bar = page.getByLabel('Budget').locator('xpath=ancestor::div[3]');
  await expect(bar).toHaveCSS('position', 'static');
});
