import { expect, test, type Page } from '@playwright/test';

const carousel = (page: Page) => page.locator('[aria-roledescription="carousel"]');
const activeTab = (page: Page) => carousel(page).locator('button[aria-current="true"]');

test('hero jasa: satu H1, indikator, dan keyboard berfungsi tanpa tombol jeda', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('h1')).toHaveCount(1);
  const first = await activeTab(page).getAttribute('aria-label');

  await expect(carousel(page).getByRole('button', { name: /putar otomatis|jeda putar/i })).toHaveCount(0);

  await activeTab(page).focus();
  await page.keyboard.press('ArrowRight');
  await expect(activeTab(page)).not.toHaveAttribute('aria-label', first ?? '');
  await expect(carousel(page).locator('[aria-roledescription="slide"]:not([inert])')).toHaveCount(1);

  // Gambar slide yang tampil harus benar-benar termuat.
  const image = carousel(page).locator('[aria-roledescription="slide"]:not([inert]) img').first();
  await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test('hero jasa: tanpa putar otomatis saat gerak dikurangi', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'networkidle' });
  const first = await activeTab(page).getAttribute('aria-label');
  await page.waitForTimeout(1500);
  await expect(activeTab(page)).toHaveAttribute('aria-label', first ?? '');
  await expect(carousel(page).getByRole('button', { name: /putar otomatis/i })).toHaveCount(0);
});

test('hero jasa: berpindah sendiri, juga sesudah pilihan manual', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.mouse.move(2, 2);
  const first = await activeTab(page).getAttribute('aria-label');
  await expect(activeTab(page)).not.toHaveAttribute('aria-label', first ?? '', { timeout: 12_000 });

  // Memilih slide sendiri tidak menghentikan pergantian berikutnya.
  await carousel(page).locator('button[aria-controls="hero-slide-0"]').click();
  await page.mouse.move(2, 2);
  await expect(activeTab(page)).toHaveAttribute('aria-controls', 'hero-slide-0');
  await expect(activeTab(page)).not.toHaveAttribute('aria-controls', 'hero-slide-0', { timeout: 12_000 });
});

test('hero jasa: kontrol tidak tertutup tombol melayang', async ({ page }) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
    { width: 390, height: 844 },
    { width: 360, height: 640 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/', { waitUntil: 'networkidle' });
    for (const control of await carousel(page).locator('button:visible').all()) {
      const covered = await control.evaluate((el) => {
        const box = el.getBoundingClientRect();
        const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        return !(top && el.contains(top));
      });
      expect(covered, `${await control.getAttribute('aria-label')} di ${viewport.width}px`).toBe(false);
    }
  }
});

test('hero jasa: satu judul halaman tetap, tidak menimpa judul slide', async ({ page }) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 1024, height: 600 },
    { width: 390, height: 844 },
    { width: 320, height: 568 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/', { waitUntil: 'networkidle' });
    const heading = page.locator('h1');
    await expect(heading).toHaveText('Servis, rakit & upgrade PC di Mangga Dua');
    const tabs = carousel(page).locator('button[aria-controls^="hero-slide-"]');
    for (let index = 0; index < (await tabs.count()); index += 1) {
      await tabs.nth(index).click();
      await expect(heading).toBeVisible();
      const top = await heading.boundingBox();
      const slide = await carousel(page).locator('[aria-roledescription="slide"]:not([inert]) h2').boundingBox();
      const label = await carousel(page)
        .locator('[aria-roledescription="slide"]:not([inert])')
        .getByText('Ilustrasi', { exact: true })
        .boundingBox();
      expect(top!.y + top!.height, `${viewport.width}px slide ${index}`).toBeLessThan(slide!.y);
      expect(top!.x + top!.width, `label di ${viewport.width}px`).toBeLessThanOrEqual(label!.x);
    }
  }
});

test('bahasa: label antarmuka berbahasa Indonesia', async ({ page }) => {
  for (const path of ['/', '/jasa']) {
    await page.goto(path, { waitUntil: 'networkidle' });
    await expect(page.locator('body')).not.toContainText(/assembly center|pc builder ·|system integrator/i);
    await expect(page.locator('main').getByText('Best Value', { exact: true })).toHaveCount(0);
  }
  await expect(page.locator('main').getByText('Premium', { exact: true }).first()).toBeVisible();
  await expect(page.locator('main').getByText('Hemat', { exact: true })).toHaveCount(0);
});
