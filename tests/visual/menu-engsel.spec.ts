import { expect, test, type Page } from '@playwright/test';

/** Animasi engsel yang sedang atau akan berjalan pada panel dan isinya. */
const hinges = (page: Page) =>
  page.evaluate(() =>
    (document.getAnimations() as CSSAnimation[])
      .filter((a) => /^(hinge-|pg-fade-in)/.test(a.animationName ?? ''))
      .map((a) => ({ name: a.animationName, ms: Number(a.effect!.getComputedTiming().endTime) }))
  );

async function openSheet(page: Page, motion: 'reduce' | 'no-preference') {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: motion });
  await page.goto('/jasa', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Lainnya', exact: true }).click();
}

test('menu engsel: panel bawah beranimasi singkat dan bisa dipakai dengan keyboard', async ({ page }) => {
  await openSheet(page, 'no-preference');
  const list = await hinges(page);
  expect(list.map((x) => x.name)).toContain('hinge-up');
  expect(list.map((x) => x.name)).toContain('hinge-item');
  for (const item of list) expect(item.ms, item.name).toBeLessThanOrEqual(200);
  const first = page.getByRole('navigation', { name: 'Menu lainnya' }).getByRole('link').first();
  await first.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/paket-rakitan$/);
});

test('menu engsel: HP tanpa hamburger (menu lain di tab bawah), menu desktop membuka dari atas', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/jasa', { waitUntil: 'networkidle' });
  await expect(page.getByRole('button', { name: 'Buka menu' })).toHaveCount(0);
  await expect(page.locator('header [data-header-search]')).toBeVisible();

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/', { waitUntil: 'networkidle' });
  const button = page.locator('header button[aria-controls]:visible').first();
  await button.click();
  expect((await hinges(page)).map((x) => x.name)).toContain('hinge-down');
  await page.keyboard.press('Escape');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(button).toBeFocused();
});

test('menu engsel: gerak dikurangi tanpa animasi', async ({ page }) => {
  await openSheet(page, 'reduce');
  await expect(page.getByRole('navigation', { name: 'Menu lainnya' })).toBeVisible();
  expect(await hinges(page)).toEqual([]);
});

test('menu engsel: perangkat lemah hanya memudar', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 }));
  await openSheet(page, 'no-preference');
  const names = (await hinges(page)).map((x) => x.name);
  expect(names).toContain('pg-fade-in');
  expect(names).not.toContain('hinge-up');
});
