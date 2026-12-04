import { expect, test, type Page } from '@playwright/test';

const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
];

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test('beranda V4: bab berurutan, gambar termuat, tanpa overflow dan galat konsol', async ({ page }) => {
  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    const errors: string[] = [];
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
    await page.goto('/', { waitUntil: 'networkidle' });

    const ids = await page
      .locator('main section[aria-labelledby]:visible')
      .evaluateAll((list) => list.map((el) => el.getAttribute('aria-labelledby')));
    expect(ids).toEqual([
      'judul-jasa',
      'judul-paket',
      'judul-bedah',
      'alur-kerja',
      'judul-toko',
      'judul-faq',
      'judul-konsultasi',
    ]);

    // Digulir dari dalam halaman: jumlah gambar berubah saat slide lain menyusul dimuat.
    await page.evaluate(async () => {
      for (const img of document.querySelectorAll<HTMLImageElement>('main img')) {
        if (img.offsetParent === null) continue;
        img.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
        await new Promise((resolve) => setTimeout(resolve, 80));
      }
    });
    await expect
      .poll(() =>
        page.evaluate(() =>
          [...document.querySelectorAll<HTMLImageElement>('main img')]
            .filter((img) => img.offsetParent !== null && !img.naturalWidth)
            .map((img) => img.currentSrc || img.src)
        )
      )
      .toEqual([]);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  }
});

test('beranda V4: paling banyak satu tombol orange di setiap layar', async ({ page }) => {
  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    await page.goto('/', { waitUntil: 'networkidle' });
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < height; y += viewport.height / 2) {
      await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y);
      const visible = await page.locator('.kss-btn-primary').evaluateAll(
        (list) =>
          list.filter((el) => {
            const box = el.getBoundingClientRect();
            return !el.closest('[inert]') && box.width > 0 && box.bottom > 0 && box.top < innerHeight;
          }).length
      );
      expect(visible, `${viewport.width}px di y=${y}`).toBeLessThanOrEqual(1);
    }
  }
});

test('beranda V4: bento jasa, tiga paket tanpa tombol keranjang, dan angka toko', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('section[aria-labelledby="judul-jasa"] article')).toHaveCount(5);

  const paket = page.locator('section[aria-labelledby="judul-paket"]');
  await expect(paket.locator('article')).toHaveCount(3);
  await expect(paket.getByText('Total paket')).toHaveCount(3);
  await expect(paket.getByRole('button')).toHaveCount(0);

  await expect(page.locator('section[aria-labelledby="alur-kerja"] .kss-stat-strip dd')).toHaveCount(4);
});

test('beranda V4: ajakan footer tidak diulang di Beranda, tetap ada di halaman lain', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('[data-footer-cta]')).toBeHidden();
  await page.locator('section[aria-labelledby="judul-jasa"]').getByRole('link', { name: /^Semua layanan/ }).click();
  await expect(page).toHaveURL(/\/jasa$/);
  await expect(page.locator('[data-footer-cta]')).toBeVisible();
});

test('beranda V4: gerak dikurangi tanpa putar otomatis dan tanpa animasi masuk', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('video')).toHaveCount(0);
  const names = await page.locator('.kss-reveal').evaluateAll((list) => list.map((el) => getComputedStyle(el).animationName));
  expect(names.length).toBeGreaterThan(0);
  expect(new Set(names)).toEqual(new Set(['none']));
});

// Tanpa transform kartu, isi rak geser tidak boleh melebarkan halaman.
test('beranda V4: tidak melebar di HP saat gerak dikurangi', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });
    expect(await overflow(page), `${width}px`).toBeLessThanOrEqual(0);
  }
});
