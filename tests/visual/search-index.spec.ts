import { expect, test } from '@playwright/test';

test('indeks pencarian tidak ikut di halaman dan tidak memuat harga', async ({ page, request }) => {
  const response = await request.get('/api/search-index');
  expect(response.ok()).toBe(true);
  const index = await response.json();
  expect(index.products.length).toBeGreaterThan(100);
  expect(index.packages.length).toBeGreaterThan(0);
  expect(index.services.length).toBeGreaterThan(0);
  // Hanya kolom ini yang boleh dikirim: tidak ada harga di indeks.
  const keys = (list: object[]) => [...new Set(list.flatMap((item) => Object.keys(item)))].sort();
  expect(keys(index.products)).toEqual(['etalase', 'image', 'name', 'slug']);
  expect(keys(index.packages)).toEqual(['name', 'slug', 'specs']);
  expect(keys(index.services)).toEqual(['name', 'slug']);
  expect(JSON.stringify(index.packages)).not.toMatch(/Rp ?\d/);

  // Produk di ujung daftar tidak tampil di Tentang kami, jadi slug-nya tidak boleh tertanam di sana.
  const html = await (await request.get('/tentang-kami')).text();
  expect(html).not.toContain(index.products.at(-1).slug);

  let requests = 0;
  page.on('request', (r) => r.url().includes('/api/search-index') && (requests += 1));
  await page.goto('/tentang-kami', { waitUntil: 'networkidle' });
  expect(requests).toBe(0);

  const button = page.getByRole('button', { name: /^Cari paket, jasa, atau produk/ });
  const dialog = page.getByRole('dialog', { name: 'Cari di situs' });
  await button.click();
  await expect(dialog.locator('a[href^="/toko/"]').first()).toBeVisible();
  await expect(dialog.getByRole('searchbox')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await button.click();
  await expect(dialog.locator('a[href^="/toko/"]').first()).toBeVisible();
  expect(requests).toBe(1);
});

test('pencarian memberi tahu bila daftar gagal dimuat, lalu bisa dicoba lagi', async ({ page }) => {
  await page.route('**/api/search-index', (route) => route.abort());
  await page.goto('/tentang-kami', { waitUntil: 'networkidle' });
  const button = page.getByRole('button', { name: /^Cari paket, jasa, atau produk/ });
  const dialog = page.getByRole('dialog', { name: 'Cari di situs' });
  await button.click();
  await expect(dialog.getByRole('status')).toContainText('gagal dimuat');
  await page.keyboard.press('Escape');
  await page.unroute('**/api/search-index');
  await button.click();
  await expect(dialog.locator('a[href^="/toko/"]').first()).toBeVisible();
});
