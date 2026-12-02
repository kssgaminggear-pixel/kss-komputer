import { expect, test } from '@playwright/test';

test.describe('filter budget paket rakitan', () => {
  for (const width of [390, 1440]) {
    test(`chip budget memfilter tanpa overflow halaman di ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/paket-rakitan', { waitUntil: 'networkidle' });
      const chips = page.getByRole('list', { name: 'Budget' }).getByRole('button');
      await expect(chips).toHaveCount(5);
      await expect(chips.first()).toHaveAttribute('aria-pressed', 'true');
      const before = await page.locator('main a[href^="/paket-rakitan/"]').count();
      await chips.nth(4).click();
      await expect(chips.nth(4)).toHaveAttribute('aria-pressed', 'true');
      const after = await page.locator('main a[href^="/paket-rakitan/"]').count();
      expect(after).toBeLessThanOrEqual(before);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});
