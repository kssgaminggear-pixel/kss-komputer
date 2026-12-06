/**
 * CMS rapi dan halaman teks (WP B4, B5). Butuh server `next dev` (mode lokal) dengan akun uji:
 * AUDIT_BASE_URL, ADMIN_TEST_EMAIL, ADMIN_TEST_PASSWORD. Menulis ke database lokal;
 * pakai database sekali pakai. Nilai uji sengaja rekaan.
 */
import { expect, test, type Page } from '@playwright/test';

const EMAIL = process.env.ADMIN_TEST_EMAIL;
const PASSWORD = process.env.ADMIN_TEST_PASSWORD;

test.skip(!EMAIL || !PASSWORD, 'Akun uji tidak diisi');
test.describe.configure({ mode: 'serial' });
test.setTimeout(300_000);

const signIn = async (page: Page) => {
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(EMAIL!);
  await page.locator('input[name="password"]').fill(PASSWORD!);
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).toHaveURL(/\/admin$/, { timeout: 60_000 });
};

const publish = async (page: Page) => {
  await page.getByRole('button', { name: 'Terbitkan' }).click();
  await page.getByRole('button', { name: 'Ya, terbitkan' }).click();
  await expect(page.getByText(/^Terbit \(versi/)).toBeVisible({ timeout: 60_000 });
};

const eventually = (page: Page, url: string, check: () => Promise<void>) =>
  expect(async () => {
    await page.goto(url);
    await check();
  }).toPass({ timeout: 60_000 });

test('layar admin baru rapi di desktop dan HP, alat lokal sudah hilang', async ({ page }) => {
  await signIn(page);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const target of ['/admin/konten/footer', '/admin/konten/tentang', '/admin/konten/kebijakan', '/admin/konten/kebijakan/syarat', '/admin/konten/seo', '/admin/konten/kontak']) {
      await page.goto(target);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${target} @${width}`).toBeLessThanOrEqual(1);
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/admin');
  await expect(page.getByRole('link', { name: 'Harga paket' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Penawaran' })).toHaveCount(0);
  await page.goto('/admin/pricing');
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto('/admin/quotes');
  await expect(page).toHaveURL(/\/admin$/);
});

test('tampilan awal publik sama: footer, tentang, kebijakan belum terbit', async ({ page }) => {
  await page.goto('/tentang-kami');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kami merakit, menguji, dan merawat PC Anda');
  await expect(page.getByText('Tim teknisi')).toBeVisible();
  await expect(page.getByText('Standar perakitan')).toBeVisible();
  await expect(page.getByRole('contentinfo').getByText('Pusat rakit PC dan jasa komputer.')).toBeVisible();
  await expect(page.getByRole('contentinfo').getByText('PT Astrindo Senayasa')).toBeVisible();
  await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Syarat dan ketentuan' })).toHaveCount(0);
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
  const org = ld.map((text) => JSON.parse(text)).flat().find((row) => Array.isArray(row['@type']));
  expect(org.openingHoursSpecification).toMatchObject({ opens: '09:00', closes: '18:00' });
  expect(org.sameAs).toHaveLength(1);

  await page.goto('/kebijakan/syarat');
  await expect(page.getByText('Syarat dan ketentuan belum terbit')).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await page.goto('/kebijakan/tidak-ada');
  await expect(page.getByText('Error 404')).toBeVisible();
  await page.goto('/toko');
  await expect(page).toHaveTitle('Toko KSS Komputer');
});

test('kontak CMS dipakai halaman akun, sosial masuk footer dan sameAs, jam ikut JSON-LD', async ({ page }) => {
  await signIn(page);
  await page.goto('/admin/konten/kontak');
  await page.getByLabel('Nomor WhatsApp').fill('0811 2222 3333');
  await page.getByLabel('Jam buka').fill('Senin - Jumat, 10:00 - 17:00 WIB');
  await page.getByRole('button', { name: 'Tambah akun' }).click();
  await page.getByLabel('Nama (mis. Instagram)').fill('Instagram');
  await page.getByLabel('Tautan profil').fill('https://instagram.com/kss.uji');
  await publish(page);

  await eventually(page, '/akun/lupa-sandi', async () => {
    await expect(page.getByRole('link', { name: 'Hubungi admin' })).toHaveAttribute('href', /wa\.me\/628112222333/);
  });
  await eventually(page, '/tentang-kami', async () => {
    await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Instagram' })).toHaveAttribute('href', 'https://instagram.com/kss.uji');
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    const org = ld.map((text) => JSON.parse(text)).flat().find((row) => Array.isArray(row['@type']));
    expect(org.sameAs).toContain('https://instagram.com/kss.uji');
    expect(org.openingHoursSpecification.dayOfWeek).toEqual(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']);
    expect(org.openingHoursSpecification.opens).toBe('10:00');
  });
});

test('footer dan Tentang kami bisa diubah lalu tayang', async ({ page }) => {
  await signIn(page);
  await page.goto('/admin/konten/footer');
  await page.waitForLoadState('networkidle');
  const description = page.getByLabel('Deskripsi toko');
  await expect(async () => {
    await description.fill('Deskripsi footer uji.');
    await expect(description).toHaveValue('Deskripsi footer uji.');
  }).toPass();
  await publish(page);
  await page.goto('/admin/konten/tentang');
  await page.getByLabel('Judul', { exact: true }).first().fill('Judul tentang uji');
  await page.getByLabel('Judul bagian').fill('Cerita uji');
  await page.getByLabel('Cerita', { exact: true }).fill('Paragraf satu.\n\nParagraf dua.');
  await publish(page);

  await eventually(page, '/tentang-kami', async () => {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Judul tentang uji');
    await expect(page.getByRole('heading', { name: 'Cerita uji' })).toBeVisible();
    await expect(page.getByText('Paragraf dua.')).toBeVisible();
    await expect(page.getByRole('contentinfo').getByText('Deskripsi footer uji.')).toBeVisible();
  });
});

test('kebijakan: kosong belum terbit; setelah ditulis dan diterbitkan tayang dan ditautkan', async ({ page }) => {
  await signIn(page);
  await page.goto('/admin/konten/kebijakan/retur');
  await page.getByLabel('Isi', { exact: true }).fill('## Subjudul uji\n\nIsi uji yang ditulis pemilik.');
  await page.getByLabel('Deskripsi untuk mesin pencari (opsional)').fill('Deskripsi retur uji.');
  await publish(page);

  await eventually(page, '/kebijakan/retur', async () => {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kebijakan retur');
    await expect(page.getByRole('heading', { name: 'Subjudul uji' })).toBeVisible();
    await expect(page.getByText('Isi uji yang ditulis pemilik.')).toBeVisible();
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', 'Deskripsi retur uji.');
    await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Kebijakan retur' })).toBeVisible();
  });
  const sitemap = await page.request.get('/sitemap.xml');
  expect(await sitemap.text()).toContain('/kebijakan/retur');
});

test('SEO: judul, deskripsi, dan gambar OG halaman bisa diubah', async ({ page }) => {
  await signIn(page);
  await page.goto('/admin/konten/seo');
  await page.getByLabel('Judul').nth(2).fill('Toko uji SEO');
  await page.getByLabel('Deskripsi').nth(2).fill('Deskripsi SEO uji untuk toko.');
  await publish(page);
  await eventually(page, '/toko', async () => {
    await expect(page).toHaveTitle('Toko uji SEO');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', 'Deskripsi SEO uji untuk toko.');
  });
  // Halaman lain tidak ikut berubah.
  await page.goto('/jasa');
  await expect(page).toHaveTitle('Jasa Rakit, Servis & Maintenance PC — KSS Komputer');
});
