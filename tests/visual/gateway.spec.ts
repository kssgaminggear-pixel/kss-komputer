import { expect, test } from '@playwright/test';

/**
 * Gateway pembayaran tanpa kunci (WP C4). Dijalankan setelah checkout.spec.ts pada server lokal yang sama
 * (akun pemilik sudah dibuat di sana):
 *   AUDIT_BASE_URL=http://localhost:3134 CHECKOUT_E2E=1 npx playwright test checkout gateway
 */
const LOCAL = Boolean(process.env.CHECKOUT_E2E);
const SIZES = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
];

test.describe('gateway tanpa env', () => {
  test.skip(!LOCAL, 'CHECKOUT_E2E tidak diisi');

  test('webhook dan cron tertutup tanpa kunci', async ({ request }) => {
    expect((await request.post('/api/payments/webhook/midtrans', { data: {} })).status()).toBe(404);
    expect((await request.post('/api/payments/webhook/xendit', { data: {} })).status()).toBe(404);
    expect((await request.get('/api/cron/payments')).status()).toBe(503);
  });

  test('admin melihat status belum dikonfigurasi dan halaman rekonsiliasi', async ({ page }) => {
    await page.goto('/admin/login?next=/admin/pengaturan');
    await page.getByLabel('Email').fill('pemilik@contoh.test');
    await page.getByLabel('Sandi', { exact: true }).fill('kuda-biru-lari-pagi');
    await page.getByRole('button', { name: 'Masuk' }).click();
    await page.waitForURL(/\/admin\/pengaturan/, { timeout: 60_000 });

    for (const size of SIZES) {
      await page.setViewportSize(size);
      await page.goto('/admin/pengaturan');
      const midtrans = page.locator('[data-gateway="midtrans"]');
      await expect(midtrans).toContainText('Belum dikonfigurasi');
      await expect(page.locator('[data-gateway="xendit"]')).toContainText('Belum dikonfigurasi');

      await page.goto('/admin/pembayaran/rekonsiliasi');
      await expect(page.getByRole('heading', { name: 'Gateway menunggu kabar' })).toBeVisible();
      await expect(page.locator('[data-gateway="midtrans"]')).toContainText('Belum dikonfigurasi');
      await expect(page.getByRole('heading', { name: 'Tidak cocok atau perlu dilihat' })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      if (process.env.CHECKOUT_SHOT_DIR) await page.screenshot({ path: `${process.env.CHECKOUT_SHOT_DIR}/rekonsiliasi-${size.width}.png`, fullPage: true });
    }
    await page.getByRole('button', { name: 'Jalankan rekonsiliasi' }).click();
    await expect(page.getByText(/Diperiksa 0/)).toBeVisible({ timeout: 30_000 });
  });
});
