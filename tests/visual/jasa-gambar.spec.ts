import { expect, test } from '@playwright/test';

test('jasa: setiap layanan punya gambar ilustrasi yang termuat dan berlabel', async ({ page }) => {
  await page.goto('/jasa', { waitUntil: 'networkidle' });
  const links = await page
    .locator('main a[href^="/jasa/"]:visible')
    .evaluateAll((nodes) => [...new Set(nodes.map((node) => node.getAttribute('href')!))]);
  expect(links.length).toBeGreaterThanOrEqual(10);

  for (const href of links) {
    await page.goto(href, { waitUntil: 'networkidle' });
    const photo = page.locator('main img[alt^="Ilustrasi"]:visible').first();
    await expect(photo, href).toBeVisible();
    await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth), { message: href }).toBeGreaterThan(0);
    await expect(page.locator('main').getByText('Ilustrasi', { exact: true }).first(), href).toBeVisible();
  }
});
