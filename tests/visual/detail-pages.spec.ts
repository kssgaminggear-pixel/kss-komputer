import { expect, test } from '@playwright/test';

const PAKET = '/paket-rakitan/kss-paket-bronze';

test('detail paket: spek lengkap, satu harga total, tanpa upgrade, FPS, atau harga part', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(PAKET, { waitUntil: 'networkidle' });
  const specs = page.locator('[data-spec-list]:visible');
  await expect(specs.locator('dt')).toHaveCount(10);
  await expect(specs).toContainText('Core i5-4590');
  expect(await specs.innerText(), 'rincian bagian tidak menampilkan harga').not.toMatch(/Rp/);
  await expect(page.locator('[data-upgrade-group]')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText(/FPS|Windows|Office|Adobe/i);
  await expect(page.locator('[data-order-card] .kss-price')).toHaveCount(1);
  await expect(page.locator('[data-order-card] a[href*="tokopedia.com/ksskomputer/pc-komputer-gaming-khusus-tokopedia-paket-bronze"]')).toBeVisible();
});

test('alamat paket contoh lama diarahkan ke daftar paket', async ({ page }) => {
  await page.goto('/paket-rakitan/kss-esports-champion-1080p', { waitUntil: 'networkidle' });
  await expect(page).toHaveURL(/\/paket-rakitan$/);
});

test('detail paket di HP: bar total menempel lalu hilang saat kartu pesan terlihat', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(PAKET, { waitUntil: 'networkidle' });
  const bar = page.locator('[data-action-bar]');
  await expect(bar).toBeVisible();
  await expect(bar.getByRole('button', { name: 'Pesan' })).toBeVisible();
  await expect(bar.getByRole('link', { name: 'Tokopedia' })).toBeVisible();
  // D5: tab bawah disembunyikan selama bar beli tampil; bar turun ke dasar layar.
  await expect(page.locator('[data-bottom-nav]')).toBeHidden();
  expect(Math.round((await bar.boundingBox())!.y + (await bar.boundingBox())!.height)).toBeGreaterThanOrEqual(843);
  await page.locator('[data-order-card]').scrollIntoViewIfNeeded();
  await expect(bar).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test('tentang kami: dipimpin gambar berlabel ilustrasi dan tanpa gulir samping', async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/tentang-kami', { waitUntil: 'networkidle' });
    const image = page.locator('main img').first();
    await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    await expect(page.locator('main').getByText('Ilustrasi', { exact: true }).first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  }
});

test('detail jasa: layanan terkait selalu tiga dan tidak memuat dirinya sendiri', async ({ page }) => {
  await page.goto('/jasa', { waitUntil: 'networkidle' });
  const paths = await page
    .locator('main a[href^="/jasa/"]:visible')
    .evaluateAll((links) => [...new Set(links.map((link) => link.getAttribute('href')!))]);
  expect(paths.length).toBe(10);
  for (const path of paths) {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    const related = page.locator('section[aria-labelledby="terkait"]:visible li a');
    await expect(related, path).toHaveCount(3);
    await expect(page.locator(`section[aria-labelledby="terkait"]:visible a[href="${path}"]`)).toHaveCount(0);
  }
});
