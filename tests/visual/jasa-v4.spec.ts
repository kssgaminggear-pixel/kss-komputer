import { expect, test, type Page } from '@playwright/test';

const PAGES = [
  '/jasa',
  '/jasa/deep-cleaning-repaste',
  '/tentang-kami',
  '/konsultasi',
  '/cek-pesanan',
  '/cek-pesanan?code=TRK-KSS-001',
];

const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
  { width: 390, height: 844 },
];

/** Gambar yang terlihat tetapi belum termuat. */
const broken = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLImageElement>('main img')]
      .filter((img) => img.getClientRects().length > 0 && !img.naturalWidth)
      .map((img) => img.currentSrc || img.src)
  );

for (const path of PAGES) {
  test(`V4 ${path}: gambar termuat, tanpa overflow, satu tombol orange per layar`, async ({ page }) => {
    for (const viewport of VIEWPORTS) {
      await page.setViewportSize(viewport);
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(path, { waitUntil: 'networkidle' });
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < height; y += viewport.height / 2) {
        await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y);
        await page.waitForTimeout(60);
        const orange = await page.locator('main .kss-btn-primary').evaluateAll(
          (list) =>
            list.filter((el) => {
              const box = el.getBoundingClientRect();
              return box.width > 0 && box.bottom > 0 && box.top < innerHeight;
            }).length
        );
        expect(orange, `${viewport.width}px di y=${y}`).toBeLessThanOrEqual(1);
      }
      await expect.poll(() => broken(page), { message: `${viewport.width}px` }).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    }
  });
}

test('cek pesanan: linimasa tampil dan kolom 4 digit belum aktif', async ({ page }) => {
  await page.goto('/cek-pesanan', { waitUntil: 'networkidle' });
  await expect(page.getByLabel('4 digit akhir nomor WhatsApp')).toBeDisabled();
  await page.getByLabel('Kode resi').fill('trk-kss-001');
  await page.getByRole('button', { name: 'Cek status' }).click();
  await expect(page.locator('[data-timeline] [aria-current="step"]')).toHaveCount(1);
});
