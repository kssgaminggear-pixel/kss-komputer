import { expect, test, type Page } from '@playwright/test';

// Ketersediaan chat ditiru agar uji sama di lokal dan produksi. Tidak ada pesan yang dikirim.
async function mockCs(page: Page) {
  await page.route('**/api/cs', (route) =>
    route.request().method() === 'GET' ? route.fulfill({ json: { configured: true } }) : route.abort()
  );
}

test('CS: tombol ada di kepala halaman dan tidak ada tombol melayang', async ({ page }) => {
  await mockCs(page);
  for (const width of [320, 390, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/jasa/upgrade-ssd-nvme', { waitUntil: 'networkidle' });
    const trigger = page.getByRole('button', { name: 'Buka CS 24 Jam' });
    await expect(page.locator('header [data-cs-trigger]')).toBeVisible();
    await expect(trigger).toHaveCount(1);
    const box = (await trigger.boundingBox())!;
    expect(box.x + box.width, `lebar ${width}`).toBeLessThanOrEqual(width);
    expect(box.y + box.height, `lebar ${width}`).toBeLessThan(120);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  }
});

test('CS: panel dibuka dari kepala, Esc menutup, fokus kembali, dan ketikan tersimpan', async ({ page }) => {
  await mockCs(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/toko', { waitUntil: 'networkidle' });
  const trigger = page.getByRole('button', { name: 'Buka CS 24 Jam' });
  const dialog = page.getByRole('dialog', { name: 'KSS CS Agent 24 jam' });
  await expect(dialog).toHaveCount(0);

  await trigger.focus();
  await page.keyboard.press('Enter');
  const input = dialog.getByPlaceholder('Tulis pertanyaan Anda...');
  await expect(input).toBeFocused();
  await input.fill('draf pertanyaan');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();

  await trigger.click();
  await expect(input).toHaveValue('draf pertanyaan');
  await dialog.getByRole('button', { name: 'Tutup CS Agent' }).click();
  await expect(dialog).toHaveCount(0);
});

test('CS: tombol tidak tampil bila chat belum dikonfigurasi', async ({ page }) => {
  await page.route('**/api/cs', (route) => route.fulfill({ json: { configured: false } }));
  await page.goto('/toko', { waitUntil: 'networkidle' });
  await expect(page.locator('[data-cs-trigger]')).toHaveCount(0);
});
