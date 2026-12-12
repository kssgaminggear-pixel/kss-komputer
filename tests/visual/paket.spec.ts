import { expect, test } from '@playwright/test';

const rupiah = (text: string) => Number(text.replace(/\D/g, ''));

test('daftar paket: kartu foto 4:3 dengan satu tombol, tanpa tabel komponen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const response = await page.goto('/paket-rakitan', { waitUntil: 'networkidle' });
  expect(await response!.text(), 'rincian komponen tidak ikut terkirim').not.toMatch(/\\?"parts\\?"/);

  const cards = page.locator('main article:visible');
  await expect(cards).toHaveCount(7);
  for (const card of await cards.all()) {
    await expect(card.locator('a, button')).toHaveCount(1);
    await expect(card).toContainText('Total paket');
    await expect(card).toContainText('Lihat detail');
  }
  await expect(page.locator('main dl:visible, main .kss-btn-tokopedia:visible')).toHaveCount(0);
  await expect(page.locator('main .kss-btn-primary:visible')).toHaveCount(1);

  const photo = cards.first().locator('img');
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('main [data-media-fallback]:visible'), 'tidak ada kartu tanpa foto').toHaveCount(0);
  await cards.first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  const frame = await cards.first().locator('a > span').first().boundingBox();
  expect(frame!.width / frame!.height).toBeCloseTo(4 / 3, 1);
});

test('pemandu jenis PC: pilih jenis, isi budget, rekomendasi tampil dan bisa dibagikan', async ({ page }) => {
  await page.goto('/paket-rakitan', { waitUntil: 'networkidle' });
  const radios = page.getByRole('radio');
  await expect(radios).toHaveCount(4);
  for (const label of ['PC office', 'PC gaming', 'PC desain', 'PC AI']) await expect(page.getByText(label, { exact: true }).first()).toBeVisible();

  // Budget kosong atau tidak masuk akal ditolak di tempat.
  await page.getByText('PC gaming', { exact: true }).first().click();
  await page.getByRole('button', { name: 'Lihat rekomendasi' }).click();
  await expect(page.locator('#f-budget-error')).toContainText('Isi budget');

  await page.getByRole('list', { name: 'Budget cepat' }).getByRole('button', { name: 'Rp 12 jt' }).click();
  await page.getByRole('button', { name: 'Lihat rekomendasi' }).click();
  await expect(page).toHaveURL(/jenis=gaming&budget=12\.000\.000/);
  const heading = page.getByRole('heading', { name: /Rekomendasi PC gaming untuk budget Rp 12 jt/ });
  await expect(heading).toBeVisible();
  await expect(heading).toBeFocused();

  const results = page.locator('#hasil article');
  expect(await results.count()).toBeGreaterThan(0);
  // Harga tidak pernah melebihi budget +15%, tanpa selisih ditulis.
  for (const price of await results.locator('.kss-price').allInnerTexts()) expect(rupiah(price)).toBeLessThanOrEqual(12_000_000 * 1.15);
  await expect(page.locator('#hasil')).not.toContainText(/selisih|hemat/i);

  // Tautan hasil langsung menampilkan hasil yang sama.
  await page.goto('/paket-rakitan?jenis=office&budget=6jt', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { name: /Rekomendasi PC office untuk budget Rp 6 jt/ })).toBeVisible();
});

test('pemandu jenis PC: budget di bawah semua pilihan menampilkan yang terdekat dan WhatsApp', async ({ page }) => {
  await page.goto('/paket-rakitan?jenis=ai&budget=3jt', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { name: /Belum ada PC AI di bawah Rp 3 jt/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Konsultasi via WhatsApp' })).toHaveAttribute('href', /wa\.me/);
});

test('daftar paket di HP: tidak melebar dan kartu jenis memuat gambar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/paket-rakitan', { waitUntil: 'networkidle' });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const imgs = page.locator('fieldset img');
  await expect(imgs).toHaveCount(4);
  for (const img of await imgs.all()) await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
});