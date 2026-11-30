import { expect, test } from '@playwright/test';

test('toko: nama tanpa awalan [Baru] dan jumlah produk serta paket disebut terpisah', async ({ page }) => {
  await page.goto('/toko', { waitUntil: 'networkidle' });
  const count = page.locator('main p[aria-live="polite"]:visible');
  await expect(count).toHaveText(/^\d+ produk · \d+ paket$/);
  await expect(page.locator('main')).not.toContainText(/\[(baru|new)\]/i);
});

test('beranda: listing penawaran tidak tampil sebagai produk terlaris', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('main')).not.toContainText(/penawaran khusus|#spec/i);
});

test('garansi ditulis tanpa kata resmi dan progres konsultasi empat langkah', async ({ page }) => {
  await page.goto('/konsultasi', { waitUntil: 'networkidle' });
  await expect(page.getByText('Pertanyaan 1 dari 4')).toBeVisible();
  await expect(page.locator('main [aria-hidden].grid-cols-4 > div')).toHaveCount(4);
  await expect(page.locator('body')).not.toContainText(/garansi resmi|resmi distributor|distributor resmi/i);
});

test('detail produk menyebut tanggal pengecekan terakhir', async ({ page, request }) => {
  const [first] = await (await request.get('/api/toko-index')).json();
  await page.goto(`/toko/${first.slug}`, { waitUntil: 'networkidle' });
  await expect(page.locator('main')).toContainText('Dicek di Tokopedia');
});
