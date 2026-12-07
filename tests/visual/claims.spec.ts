import { expect, test } from '@playwright/test';

/** Klaim yang tidak dikonfirmasi pemilik tidak boleh muncul lagi. */
const REMOVED =
  /anti.?stati[ck]|mangga dua mall|harco|ksskomputer\.id|2\.500\+|4\.9\/5|tahun pengalaman|bebas biaya rakit|gratis packing kayu|garansi 99|\b99 th\b|tokopedia (resmi|official)|toko resmi|kryonaut|mx-[46]\b|real-time|garansi toko|garansi pengerjaan|bergaransi toko|faktur pajak|tukar baru|1 to 1|7 hari pertama|after.?sales/i;

const PAGES = [
  '/',
  '/jasa',
  '/jasa/deep-cleaning-repaste',
  '/jasa/rakit-pc-custom',
  '/konsultasi',
  '/tentang-kami',
  '/toko',
  '/paket-rakitan',
  '/paket-rakitan/kss-paket-bronze',
  '/cek-pesanan',
];

for (const path of PAGES) {
  test(`klaim dan alamat lama tidak tampil: ${path}`, async ({ page }) => {
    await page.goto(path, { waitUntil: 'networkidle' });
    const text = await page.evaluate(() =>
      [
        document.body.innerText,
        ...Array.from(document.querySelectorAll('meta[content]'), (el) => el.getAttribute('content')),
        ...Array.from(document.querySelectorAll('img[alt]'), (el) => el.getAttribute('alt')),
        ...Array.from(document.querySelectorAll('script[type="application/ld+json"]'), (el) => el.textContent),
      ].join('\n')
    );
    expect(text.match(REMOVED)?.[0] ?? null).toBeNull();
    await expect(page.locator('footer')).toContainText('Mangga Dua Orion Dusit Lt 1 No 8');
    // Email disembunyikan sampai pemilik punya kotak surat aktif.
    await expect(page.locator('body')).not.toContainText(/halo@kssgo|rata-rata rating/i);
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
  });
}

test('cek pesanan tanpa data contoh, jujur saat pelacakan belum aktif, dan tidak diindeks', async ({ page, request }) => {
  await page.goto('/cek-pesanan?code=TRK-KSS-001', { waitUntil: 'networkidle' });
  await expect(page.locator('body')).not.toContainText(/TRK-KSS|BCA confirmed|Ahmad Fauzi|Budi Santoso|Dewi Putri|contoh/i);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  expect(await (await request.get('/sitemap.xml')).text()).not.toContain('/cek-pesanan');
  if (!process.env.SERVICE_E2E) {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pelacakan online belum aktif');
    await expect(page.getByRole('link', { name: /WhatsApp/ }).first()).toHaveAttribute('href', /^https:\/\/wa\.me\/\d+/);
    await expect(page.getByRole('button', { name: 'Cek status' })).toHaveCount(0);
  }
});
test('pesanan hanya lewat WhatsApp admin atau Tokopedia, tanpa tujuan transfer', async ({ page }) => {
  await page.goto('/paket-rakitan/kss-paket-bronze');
  const paket = page.locator('[data-cara-pesan]:visible');
  await expect(paket).toContainText('WhatsApp admin atau Tokopedia');

  await page.goto('/');
  await page.locator('#toko-kss button[aria-label$="ke keranjang"]:enabled').first().click();
  const drawer = page.getByRole('dialog', { name: 'Keranjang toko' });
  await expect(drawer.getByRole('button', { name: 'Pesan via WhatsApp admin' })).toBeVisible();
  await expect(drawer.getByRole('link', { name: /^Beli .+ di Tokopedia$/ })).toHaveAttribute('href', /^https:\/\/www\.tokopedia\.com\/[^/]+\/.+/);
  await expect(drawer).not.toContainText(/transfer|rekening|midtrans/i);

  await page.evaluate(() => {
    window.open = (url) => {
      (window as unknown as { __wa: string }).__wa = String(url);
      return null;
    };
  });
  await drawer.getByRole('button', { name: 'Pesan via WhatsApp admin' }).click();
  const message = decodeURIComponent(await page.evaluate(() => (window as unknown as { __wa: string }).__wa));
  expect(message).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);
  expect(message).toContain('cara pembayarannya');
  expect(message).not.toMatch(/transfer|rekening/i);
});

test('pembayaran lewat WhatsApp dan janji same-day tidak berlaku untuk rakitan', async ({ page }) => {
  await page.goto('/paket-rakitan/kss-paket-bronze', { waitUntil: 'networkidle' });
  await expect(page.locator('main')).not.toContainText(/same.?day|1 hari/i);
  const footer = page.locator('footer');
  await expect(footer).toContainText('Pembayaran dikonfirmasi lewat WhatsApp');
  await expect(footer).not.toContainText(/\b(BCA|Mandiri|QRIS|Shopee)\b/);
});

test('halaman jasa tanpa angka harga dan tanpa janji gratis', async ({ page }) => {
  for (const path of ['/jasa', '/jasa/rakit-pc-custom', '/jasa/konsultasi-cek-spesifikasi', '/konsultasi', '/tentang-kami']) {
    const response = await page.goto(path, { waitUntil: 'networkidle' });
    expect(response!.status(), path).toBe(200);
    await expect(page.locator('body'), path).not.toContainText(/gratis|tanpa biaya/i);
    if (path.startsWith('/jasa')) await expect(page.locator('main:visible'), path).not.toContainText(/Rp/);
  }
  await page.goto('/jasa', { waitUntil: 'networkidle' });
  await expect(page.locator('main [data-service-card]:visible').first()).toContainText('Tanya harga lewat WhatsApp');
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('body')).not.toContainText(/gratis|tanpa biaya|biaya jasa paling rendah/i);
});

test('alamat penawaran contoh lama tidak lagi tampil, /penawaran ke konsultasi', async ({ page, request }) => {
  // /penawaran/[kode] kini penawaran sungguhan (WP D2); kode contoh lama tidak ada.
  const old = await request.get('/penawaran/KSS-Q-202611-001', { maxRedirects: 0 });
  expect(old.status()).toBe(404);
  await page.goto('/penawaran', { waitUntil: 'networkidle' });
  await expect(page).toHaveURL(/\/konsultasi$/);
});
