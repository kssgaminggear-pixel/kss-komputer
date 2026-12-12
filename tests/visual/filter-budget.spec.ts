import { expect, test } from '@playwright/test';

test.describe('pemandu paket rakitan', () => {
  for (const width of [390, 1440]) {
    test(`tanpa overflow halaman dan chip budget cepat mengisi input di ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/paket-rakitan', { waitUntil: 'networkidle' });
      await page.getByText('PC desain', { exact: true }).first().click();
      const chips = page.getByRole('list', { name: 'Budget cepat' }).getByRole('button');
      await expect(chips).toHaveCount(4);
      await chips.nth(2).click();
      await expect(page.getByLabel('Budget dalam rupiah')).toHaveValue('30.000.000');
      // Penggeser dan kolom ketik saling menyinkronkan nilai.
      const slider = page.getByRole('slider', { name: 'Geser untuk mengubah budget' });
      await slider.fill('45000000');
      await expect(page.getByLabel('Budget dalam rupiah')).toHaveValue('45.000.000');
      await page.getByLabel('Budget dalam rupiah').fill('20jt');
      await expect(slider).toHaveValue('20000000');
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});
