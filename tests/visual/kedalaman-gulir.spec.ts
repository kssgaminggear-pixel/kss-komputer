import { expect, test, type Page } from '@playwright/test';

const PATHS = ['/', '/jasa', '/toko', '/paket-rakitan'];

/** Keadaan setiap kartu berkedalaman yang sedang terlihat di halaman aktif. */
const cards = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.kss-depth-in')]
      .filter((el) => el.getClientRects().length > 0)
      .map((el) => {
        const style = getComputedStyle(el);
        return { name: style.animationName, opacity: Number(style.opacity), top: el.getBoundingClientRect().top };
      })
  );

for (const path of PATHS) {
  test(`kedalaman gulir ${path}: isi selalu terbaca dan halaman tidak melebar`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(path, { waitUntil: 'networkidle' });
      const first = await cards(page);
      expect(first.length).toBeGreaterThan(0);
      expect(first.every((card) => card.name === 'depth-in')).toBe(true);
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < Math.min(height, 4000); y += 350) {
        await page.evaluate((to) => window.scrollTo({ top: to, behavior: 'instant' }), y);
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
        for (const card of await cards(page)) expect(card.opacity).toBeGreaterThanOrEqual(0.7);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      }
    }
  });
}

test('kedalaman gulir: kartu yang sudah masuk penuh tampil utuh', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/jasa', { waitUntil: 'networkidle' });
  const card = page.locator('.kss-depth-in:visible').nth(2);
  await card.evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 700, behavior: 'instant' }));
  const partial = await card.evaluate((el) => Number(getComputedStyle(el).opacity));
  await card.evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await expect.poll(() => card.evaluate((el) => Number(getComputedStyle(el).opacity))).toBe(1);
  expect(partial).toBeLessThan(1);
});

test('kedalaman gulir: gerak dikurangi dan perangkat lemah tetap diam', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/jasa', { waitUntil: 'networkidle' });
  expect((await cards(page)).every((card) => card.name === 'none' && card.opacity === 1)).toBe(true);

  await page.addInitScript(() => Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 }));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/jasa', { waitUntil: 'networkidle' });
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'lite');
  expect((await cards(page)).every((card) => card.name === 'none' && card.opacity === 1)).toBe(true);
});
