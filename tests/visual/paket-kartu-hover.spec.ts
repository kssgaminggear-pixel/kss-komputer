import { expect, test } from '@playwright/test';

const scaleOf = (el: Element) => parseFloat(getComputedStyle(el).scale === 'none' ? '1' : getComputedStyle(el).scale);

test.describe('kartu paket: efek hover dan fokus (desktop)', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('foto membesar saat kursor di atas kartu, tata letak tidak bergeser', async ({ page }) => {
    await page.goto('/paket-rakitan');
    const grid = page.locator('#semua-paket ~ *, #semua-paket').first();
    const card = page.locator('#semua-paket').locator('xpath=ancestor::section').locator('article.kss-zoom').nth(1);
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    const gridBox = await page.locator('#semua-paket').locator('xpath=ancestor::section').boundingBox();
    const before = await card.boundingBox();
    await card.hover();
    await page.waitForTimeout(600);
    const scale = await card.locator('[data-zoom]').first().evaluate(scaleOf);
    expect(scale).toBeGreaterThan(1.04);
    const after = await card.boundingBox();
    expect(after!.width).toBeCloseTo(before!.width, 0);
    expect(after!.height).toBeCloseTo(before!.height, 0);
    const gridAfter = await page.locator('#semua-paket').locator('xpath=ancestor::section').boundingBox();
    expect(gridAfter!.height).toBeCloseTo(gridBox!.height, 0);
    void grid;
  });

  test('fokus keyboard pada kartu juga memperbesar foto', async ({ page }) => {
    await page.goto('/paket-rakitan');
    const card = page.locator('#semua-paket').locator('xpath=ancestor::section').locator('article.kss-zoom').nth(1);
    await card.scrollIntoViewIfNeeded();
    await card.locator('a').first().focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await page.waitForTimeout(600);
    expect(await card.locator('[data-zoom]').first().evaluate(scaleOf)).toBeGreaterThan(1.04);
  });

  test('kartu jenis ikut zoom saat hover', async ({ page }) => {
    await page.goto('/paket-rakitan');
    const label = page.getByRole('radiogroup').locator('label').nth(1);
    await label.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await label.hover();
    await page.waitForTimeout(600);
    expect(await label.locator('[data-zoom]').first().evaluate(scaleOf)).toBeGreaterThan(1.04);
  });

  test('gerak dikurangi: tanpa zoom dan tanpa geser', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/paket-rakitan');
    const card = page.locator('#semua-paket').locator('xpath=ancestor::section').locator('article.kss-zoom').nth(1);
    await card.scrollIntoViewIfNeeded();
    await card.hover();
    await page.waitForTimeout(600);
    expect(await card.locator('[data-zoom]').first().evaluate(scaleOf)).toBeLessThanOrEqual(1.001);
    expect(await card.evaluate((el) => getComputedStyle(el).translate)).toBe('none');
  });

  test('tanpa gulir samping dan semua foto kartu termuat', async ({ page }) => {
    await page.goto('/paket-rakitan?jenis=gaming&budget=12jt');
    for (let i = 0; i < 14; i++) {
      await page.mouse.wheel(0, 500);
      await page.waitForTimeout(150);
    }
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const bad = await page.evaluate(
      () => [...document.querySelectorAll<HTMLImageElement>('main article img')].filter((i) => i.offsetWidth > 0 && i.naturalWidth === 0).length,
    );
    expect(bad).toBe(0);
  });
});
