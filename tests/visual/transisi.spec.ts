import { expect, test, type Page } from '@playwright/test';

interface Record_ {
  calls: number;
  errors: string[];
}
declare global {
  interface Window {
    __vt: Record_;
  }
}

/** Mencatat setiap transisi dan kegagalannya, misalnya nama gambar yang ganda. */
async function recordTransitions(page: Page) {
  await page.addInitScript(() => {
    window.__vt = { calls: 0, errors: [] };
    const original = document.startViewTransition;
    if (!original) return;
    document.startViewTransition = function (this: Document, ...args: Parameters<typeof original>) {
      window.__vt.calls += 1;
      const transition = original.apply(this, args);
      transition.ready.catch((error: Error) => window.__vt.errors.push(`${error.name}: ${error.message}`));
      return transition;
    } as typeof original;
  });
}

const FLOWS = [
  { from: '/jasa', link: 'main a[href^="/jasa/"]:visible', to: /\/jasa\/.+/ },
  { from: '/paket-rakitan', link: 'main article a[href^="/paket-rakitan/"]:visible', to: /\/paket-rakitan\/.+/ },
  { from: '/', link: 'main article a[href^="/paket-rakitan/"]:visible', to: /\/paket-rakitan\/.+/ },
];

for (const flow of FLOWS) {
  test(`transisi dari ${flow.from}: gambar kartu dianimasikan tanpa kegagalan`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await recordTransitions(page);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(flow.from, { waitUntil: 'networkidle' });
    const link = page.locator(flow.link).first();
    // Animasi hanya terjadi bila halaman tujuan sudah dimuat lebih dulu saat tautan terlihat.
    await link.scrollIntoViewIfNeeded();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);
    await link.click();
    await expect(page).toHaveURL(flow.to);
    await expect(page.locator('h1:visible')).toHaveCount(1);
    await page.waitForTimeout(600);
    const record = await page.evaluate(() => window.__vt);
    expect(record.calls).toBeGreaterThan(0);
    expect(record.errors).toEqual([]);

    await page.goBack({ waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => window.__vt.errors)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('transisi: navigasi tetap jalan di browser tanpa dukungan', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(document, 'startViewTransition', { value: undefined, configurable: true });
  });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/jasa', { waitUntil: 'networkidle' });
  await page.locator('main a[href^="/jasa/"]:visible').first().click();
  await expect(page).toHaveURL(/\/jasa\/.+/);
  await expect(page.locator('h1:visible')).toHaveCount(1);
  expect(errors).toEqual([]);
});