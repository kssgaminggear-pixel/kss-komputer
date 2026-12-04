import { expect, test } from '@playwright/test';

const PAKET = '/paket-rakitan/kss-paket-bronze';

test('paket V4: gambar kepala termuat dan berlabel ilustrasi, tanpa gulir samping', async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/paket-rakitan', { waitUntil: 'networkidle' });
    const header = page.locator('main header:visible');
    await expect.poll(() => header.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await expect(header.getByText('Ilustrasi', { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  }
});

test('detail paket V4: tab galeri dan rincian dipakai dengan keyboard, lightbox ditutup Esc', async ({ page }) => {
  await page.goto(PAKET, { waitUntil: 'networkidle' });
  const main = page.getByRole('button', { name: /^Perbesar Foto unit/ });
  await main.focus();
  await page.keyboard.press('Enter');
  const lightbox = page.getByRole('dialog', { name: 'Foto diperbesar' });
  await expect(lightbox).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(lightbox).toBeHidden();
  await expect(main).toBeFocused();

  const views = page.getByRole('tablist', { name: 'Pilih tampilan' });
  await views.getByRole('tab', { name: 'Foto unit' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(views.getByRole('tab', { name: 'Isi paket 3D' })).toBeFocused();
  await expect(page.locator('[data-isi-paket]:visible')).toBeVisible();

  const details = page.getByRole('tablist', { name: 'Rincian paket' });
  await details.getByRole('tab', { name: 'Spesifikasi' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tabpanel', { name: 'Termasuk' })).toContainText('Perakitan dan instalasi');
  await expect(page.locator('[data-spec-list]')).toBeHidden();
});
