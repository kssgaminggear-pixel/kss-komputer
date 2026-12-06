import { expect, test } from '@playwright/test';

/**
 * Tiket servis. Alur penuh butuh `next dev` (mode lokal) dengan database `.data` baru:
 *   AUDIT_BASE_URL=http://localhost:3137 SERVICE_E2E=1 ADMIN_PASSWORD=<sama dengan server>
 */
const LOCAL = Boolean(process.env.SERVICE_E2E);
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? '';
const PASSWORD = 'kuda-biru-lari-pagi';

test('admin buat tiket, ubah tahap, pelanggan cek status, booking web tertaut ke akun', async ({ browser, baseURL }) => {
  test.skip(!LOCAL, 'SERVICE_E2E tidak diisi');
  test.setTimeout(300_000);
  const slow = { timeout: 60_000 };
  const suffix = Date.now().toString().slice(-8);
  const phone = `0812${suffix}`;
  const last4 = suffix.slice(-4);

  // Admin
  const adminContext = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 } });
  const admin = await adminContext.newPage();
  await admin.goto('/admin/login?next=/admin/servis');
  await admin.getByLabel('Password admin lama').fill(ADMIN_PASSWORD);
  await admin.getByLabel('Nama').fill('Pemilik Uji');
  await admin.getByLabel('Email').fill('pemilik@contoh.test');
  await admin.getByLabel('Sandi baru (minimal 10 karakter)').fill(PASSWORD);
  await admin.getByRole('button', { name: 'Buat akun pemilik' }).click();
  await admin.waitForURL(/\/admin\/servis/, slow);

  await admin.locator('[data-new-ticket] summary').click();
  await admin.getByLabel('Nama pelanggan').fill('Budi Santoso');
  await admin.getByLabel('Nomor WhatsApp').fill(phone);
  await admin.getByLabel('Perangkat').fill('Laptop ASUS');
  await admin.getByLabel('Keluhan').fill('Mati total, lampu pengisi daya tidak menyala');
  await admin.getByRole('button', { name: 'Buat tiket' }).click();
  await admin.waitForURL(/\/admin\/servis\/SRV-/, slow);
  const code = admin.url().split('/').pop()!;
  await expect(admin.locator('[data-ticket-stage="received"]')).toBeVisible();
  await expect(admin.getByRole('link', { name: 'Kabari lewat WhatsApp' })).toHaveAttribute('href', /^https:\/\/wa\.me\/62812\d+\?text=/);

  await admin.getByLabel('Pindah ke tahap').selectOption('diagnosis');
  await admin.getByLabel('Catatan untuk pelanggan (tampil di Cek pesanan)').fill('Sedang diperiksa teknisi');
  await admin.getByLabel('Catatan internal').first().fill('Curiga adaptor rusak');
  await admin.getByRole('button', { name: 'Perbarui tahap' }).click();
  await expect(admin.locator('[data-ticket-stage="diagnosis"]')).toBeVisible(slow);
  await expect(admin.getByText('Internal: Curiga adaptor rusak')).toBeVisible();

  // Pelanggan tanpa akun
  const customer = await (await browser.newContext({ baseURL, viewport: { width: 390, height: 844 } })).newPage();
  await customer.goto('/cek-pesanan');
  await customer.getByLabel('Kode servis').fill(code.toLowerCase());
  await customer.getByLabel('4 digit akhir nomor WhatsApp').fill('0000');
  await customer.getByRole('button', { name: 'Cek status' }).click();
  await expect(customer.getByText('4 digit akhir nomor WhatsApp tidak cocok')).toBeVisible(slow);
  await customer.getByLabel('4 digit akhir nomor WhatsApp').fill(last4);
  await customer.getByRole('button', { name: 'Cek status' }).click();
  await expect(customer.locator('[data-timeline] [aria-current="step"]')).toHaveCount(1, slow);
  await expect(customer.locator('[data-timeline] [data-stage="diagnosis"]')).toHaveAttribute('data-state', 'active');
  const body = customer.locator('body');
  await expect(body).toContainText('Sedang diperiksa teknisi');
  await expect(body).toContainText('Bu**');
  await expect(body).not.toContainText(/Curiga adaptor|Santoso|0812/);
  expect(await customer.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

  // Akun pelanggan: booking saat masuk tertaut ke akun
  const mine = `0813${suffix}`;
  await customer.goto('/akun/daftar');
  await customer.getByLabel('Nama').fill('Sari Uji');
  await customer.getByLabel('Nomor WhatsApp').fill(mine);
  await customer.getByLabel('Sandi', { exact: true }).fill(PASSWORD);
  await customer.getByRole('checkbox').check();
  await customer.getByRole('button', { name: 'Buat akun' }).click();
  await expect(customer.getByRole('heading', { name: 'Halo, Sari Uji' })).toBeVisible(slow);

  await customer.setViewportSize({ width: 1440, height: 900 });
  await customer.goto('/jasa/deep-cleaning-repaste');
  await customer.evaluate(() => {
    window.open = () => null;
  });
  const form = customer.locator('form:visible', { has: customer.getByRole('button', { name: 'Kirim booking via WhatsApp' }) }).first();
  await form.getByLabel('Nama lengkap').fill('Sari Uji');
  await form.getByLabel('No. WhatsApp').fill(mine);
  await form.getByLabel('Keluhan / kebutuhan').fill('Kipas berisik dan suhu tinggi');
  await form.getByRole('button', { name: 'Kirim booking via WhatsApp' }).click();
  await expect(customer.getByRole('status').filter({ hasText: 'Booking tersimpan' })).toContainText(/SRV-/, slow);

  await customer.goto('/akun/servis');
  await expect(customer.locator('[data-ticket]')).toHaveCount(1, slow);
  await expect(customer.locator('[data-ticket]')).toContainText('Kipas berisik');
  await expect(customer.locator('[data-ticket]')).toContainText('Diterima');

  // Daftar pelanggan admin
  await admin.goto('/admin/pelanggan?q=Sari');
  await expect(admin.getByText('Sari Uji')).toBeVisible(slow);
});
