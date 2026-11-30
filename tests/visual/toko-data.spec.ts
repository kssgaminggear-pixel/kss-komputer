import { expect, test, type Page } from '@playwright/test';
import type { PublicMarketplaceProduct } from '../../src/lib/marketplace/types';

const productLinks = (page: Page) => page.locator('main li a[href^="/toko/"]:not([href^="/toko/etalase/"]):visible');
const search = (page: Page) => page.getByRole('searchbox', { name: 'Cari di toko KSS Komputer' });

function countRequests(page: Page) {
  const seen = { total: 0 };
  page.on('request', (r) => r.url().includes('/api/toko-index') && (seen.total += 1));
  return seen;
}

test('toko: daftar lengkap tidak ikut di halaman, diunduh sekali saat muat lebih banyak', async ({ page, request }) => {
  const list: PublicMarketplaceProduct[] = await (await request.get('/api/toko-index')).json();
  expect(list.length).toBeGreaterThan(100);
  const html = await (await request.get('/toko')).text();
  expect(html).not.toContain(list.at(-1)!.slug);

  const requests = countRequests(page);
  await page.goto('/toko', { waitUntil: 'networkidle' });
  expect(requests.total).toBe(0);
  const count = page.locator('main p[aria-live="polite"]:visible');
  const total = await count.innerText();
  expect(parseInt(total, 10)).toBeGreaterThanOrEqual(list.length);

  const more = page.getByRole('button', { name: /^Muat lebih banyak/ });
  await expect(more).toContainText(`(${list.length - 24} lagi)`);
  const before = await productLinks(page).count();
  await more.click();
  await expect(more).toContainText(`(${list.length - 48} lagi)`);
  expect(await productLinks(page).count()).toBeGreaterThan(before);
  await expect(count).toHaveText(total);
  expect(requests.total).toBe(1);
});

test('toko: cari dan urutan memakai daftar lengkap, juga dari tautan langsung', async ({ page, request }) => {
  const list: PublicMarketplaceProduct[] = await (await request.get('/api/toko-index')).json();
  // Produk paling sepi penjualan tidak ada di halaman pertama.
  const last = list.at(-1)!;
  await page.goto('/toko', { waitUntil: 'networkidle' });
  await search(page).fill(last.name);
  await expect(page.locator(`main a[href="/toko/${last.slug}"]:visible`).first()).toBeVisible();

  const cheapest = [...list].sort((a, b) => a.priceIdr - b.priceIdr)[0].priceIdr;
  await page.goto('/toko?sort=termurah&jenis=produk', { waitUntil: 'networkidle' });
  await expect(productLinks(page).first()).toBeVisible();
  const href = await productLinks(page).first().getAttribute('href');
  expect(list.find((item) => `/toko/${item.slug}` === href)!.priceIdr).toBe(cheapest);
});

test('toko: etalase hanya memuat isinya sendiri dan tanpa unduhan di awal', async ({ page, request }) => {
  const list: PublicMarketplaceProduct[] = await (await request.get('/api/toko-index')).json();
  const requests = countRequests(page);
  await page.goto('/toko', { waitUntil: 'networkidle' });
  const shelf = await page.locator('main nav a[href^="/toko/etalase/"]:visible').first().getAttribute('href');
  await page.goto(shelf!, { waitUntil: 'networkidle' });
  expect(requests.total).toBe(0);
  const count = parseInt(await page.locator('main p[aria-live="polite"]:visible').innerText(), 10);
  expect(count).toBeGreaterThan(0);
  expect(count).toBeLessThan(list.length);
});

test('toko: kegagalan unduhan diberitahukan dan bisa dicoba lagi', async ({ page }) => {
  await page.route('**/api/toko-index', (route) => route.abort());
  await page.goto('/toko', { waitUntil: 'networkidle' });
  await search(page).fill('monitor');
  await expect(page.getByRole('status').filter({ hasText: 'gagal dimuat' })).toBeVisible();
  await page.unroute('**/api/toko-index');
  await page.getByRole('button', { name: 'Coba lagi' }).click();
  await expect(productLinks(page).first()).toBeVisible();
});
