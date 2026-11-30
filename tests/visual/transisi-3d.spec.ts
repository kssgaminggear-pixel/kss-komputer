import { expect, test, type Page } from '@playwright/test';

type Seen = { pseudo: string; name: string; ms: number }[];

/** Merekam animasi transisi halaman yang benar-benar berjalan. */
async function record(page: Page) {
  await page.evaluate(() => {
    const win = window as Window & { __pg?: Seen };
    type Seen = { pseudo: string; name: string; ms: number }[];
    win.__pg = [];
    const tick = () => {
      for (const animation of document.getAnimations() as CSSAnimation[]) {
        const effect = animation.effect as KeyframeEffect | null;
        const pseudo = effect?.pseudoElement ?? '';
        if (!effect || !pseudo.startsWith('::view-transition-')) continue;
        if (!animation.animationName?.startsWith('pg-') && !pseudo.includes('upgrade-ssd')) continue;
        const ms = Number(effect.getComputedTiming().endTime);
        if (!win.__pg!.some((x) => x.pseudo === pseudo && x.name === animation.animationName)) {
          win.__pg!.push({ pseudo, name: animation.animationName, ms });
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
const seen = (page: Page) => page.evaluate(() => (window as Window & { __pg?: Seen }).__pg ?? []);

async function openJasaDetail(page: Page) {
  await page.goto('/jasa', { waitUntil: 'networkidle' });
  const link = page.locator('main a.kss-btn-dark:visible[href^="/jasa/"]').first();
  await link.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  await record(page);
  await link.click();
  await expect(page).toHaveURL(/\/jasa\/.+/);
  await page.waitForTimeout(700);
}

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`transisi kedalaman maju lalu mundur di lebar ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await openJasaDetail(page);
    const forward = await seen(page);
    expect(forward.map((x) => x.name)).toContain('pg-depth-in');
    // Halaman lama harus ikut mundur, bukan sekadar memudar.
    expect(forward.filter((x) => x.name === 'pg-depth-out').map((x) => x.ms)).toEqual([160]);
    for (const item of forward) expect(item.ms, item.pseudo).toBeLessThanOrEqual(380);
    // Kartu tanpa pasangan tidak boleh membayang lama di atas halaman baru.
    for (const item of forward.filter((x) => x.pseudo.includes('upgrade-ssd'))) {
      expect(item.ms, item.pseudo).toBeLessThanOrEqual(80);
    }

    await record(page);
    await page.locator('nav[aria-label="Breadcrumb"]:visible a[href="/jasa"]').click();
    await expect(page).toHaveURL(/\/jasa$/);
    await page.waitForTimeout(700);
    const back = (await seen(page)).map((x) => x.name);
    expect(back).toContain('pg-depth-in');
    expect(back).toContain('pg-depth-out');
    await page.goBack();
    await expect(page).toHaveURL(/\/jasa\/.+/);
    expect(errors).toEqual([]);
  });
}

test('transisi: perangkat lemah hanya memudar', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openJasaDetail(page);
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'lite');
  const names = (await seen(page)).map((x) => x.name);
  expect(names).toContain('pg-fade-in');
  expect(names).not.toContain('pg-depth-in');
  expect(names).not.toContain('pg-depth-out');
});

test('transisi: gerak dikurangi berpindah tanpa durasi', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openJasaDetail(page);
  for (const item of await seen(page)) expect(item.ms).toBeLessThanOrEqual(1);
});
