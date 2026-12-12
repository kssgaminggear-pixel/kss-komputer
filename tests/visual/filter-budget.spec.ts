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
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});
