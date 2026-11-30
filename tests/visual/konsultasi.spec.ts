import { expect, test, type Page } from '@playwright/test';

/** Direkam dari versi sebelum desain ulang: pesan dan rekomendasi tidak boleh berubah. */
const BASELINE = {
  rakit: {
    wa: 'https://wa.me/6289675437066?text=*HALO%20TEKNISI%20KSS%20KOMPUTER%2C%20SAYA%20MAU%20KONSULTASI%20RAKITAN%20PC%3A*%0A%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%0A*Nama%20Konsumen%3A*%20Budi%0A*Estimasi%20Budget%3A*%20Rp%2015.000.000%0A*Kebutuhan%20Utama%3A*%20Gaming%201080p%2C%20Editing%20%2F%20Desain%0A*Preferensi%20Platform%3A*%20AMD%0A*Target%20Resolusi%20%2F%20Monitor%3A*%20Warna%20Hitam%20%2F%20Fullset%0A%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%0AMohon%20dibuatkan%20rekomendasi%20racikan%20spesifikasi%20terbaik%20%26%20seimbang%20di%20budget%20tersebut.%20Terima%20kasih!',
    links: ['/paket-rakitan/kss-apex-am5-gaming-1080p-ultra', '/paket-rakitan/kss-esports-champion-1080p'],
  },
  upgrade: {
    wa: 'https://wa.me/6289675437066?text=*HALO%20TEKNISI%20KSS%20KOMPUTER%2C%20SAYA%20MAU%20KONSULTASI%20RAKITAN%20PC%3A*%0A%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%0A*Estimasi%20Budget%3A*%20Rp%2010.000.000%0A*Kebutuhan%20Utama%3A*%20Kebutuhan%20umum%0A%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%0AMohon%20dibuatkan%20rekomendasi%20racikan%20spesifikasi%20terbaik%20%26%20seimbang%20di%20budget%20tersebut.%20Terima%20kasih!',
    links: ['/paket-rakitan/kss-esports-champion-1080p', '/paket-rakitan/kss-office-cashier-hemat'],
  },
  servis: {
    wa: 'https://wa.me/6289675437066?text=*BOOKING%20JASA%20SERVIS%20%E2%80%94%20KSS%20KOMPUTER*%0A%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%0A*Layanan%3A*%20Konsultasi%20Servis%0A*Nama%3A*%20Calon%20Konsumen%0A*Tipe%20Perangkat%3A*%20Laptop%0A*Keluhan%20%2F%20Kebutuhan%3A*%0APC%20menyala%20tanpa%20tampilan%0AKebutuhan%3A%20Cepat%20panas%20%2F%20restart%20sendiri%2C%20Instalasi%20ulang%20OS%0A%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%E2%94%81%0AMohon%20konfirmasi%20jadwal%20%26%20estimasi%20biaya.%20Terima%20kasih!',
    links: ['/jasa/rakit-pc-custom', '/jasa/deep-cleaning-repaste'],
  },
};

const press = async (page: Page, name: string) => {
  const button = page.getByRole('main').getByRole('button', { name, exact: true });
  await button.focus();
  await page.keyboard.press('Enter');
};
const goal = async (page: Page, name: RegExp) => {
  await page.getByRole('main').getByRole('button', { name }).focus();
  await page.keyboard.press('Enter');
};

async function expectResult(page: Page, expected: { wa: string; links: string[] }) {
  await expect(page.getByRole('link', { name: /via WA$/ }).last()).toHaveAttribute('href', expected.wa);
  const links = await page
    .locator('main article a[href^="/paket-rakitan/"]:visible, main a[href^="/jasa/"]:visible')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')));
  expect(links).toEqual(expected.links);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/konsultasi', { waitUntil: 'networkidle' });
});

test('konsultasi rakit selesai lewat keyboard dengan pesan yang sama', async ({ page }) => {
  await press(page, 'Lanjut');
  await page.getByLabel('Budget konsultasi').fill('15000000');
  await expect(page.getByRole('button', { name: '15 juta' })).toHaveAttribute('aria-pressed', 'true');
  await press(page, 'Lanjut');
  await press(page, 'Gaming 1080p');
  await press(page, 'Editing / Desain');
  await press(page, 'Lanjut');
  await press(page, 'AMD');
  await press(page, 'Hitam');
  await press(page, 'Fullset');
  await page.getByLabel('Nama (opsional)').fill('Budi');
  await press(page, 'Lanjut');
  await expectResult(page, BASELINE.rakit);
});

test('konsultasi upgrade tanpa isian memberi pesan yang sama', async ({ page }) => {
  await goal(page, /^Upgrade PC lama/);
  for (let index = 0; index < 4; index += 1) await press(page, 'Lanjut');
  await expectResult(page, BASELINE.upgrade);
});

test('konsultasi servis meminta keluhan lalu memberi pesan yang sama', async ({ page }) => {
  await goal(page, /^Konsultasi servis/);
  await press(page, 'Lanjut');
  await press(page, 'Lanjut');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Ceritakan keluhan');
  await page.getByLabel('Keluhan perangkat').fill('PC menyala tanpa tampilan');
  await press(page, 'Lanjut');
  await press(page, 'Cepat panas / restart sendiri');
  await press(page, 'Instalasi ulang OS');
  await press(page, 'Lanjut');
  await page.getByLabel('Tipe perangkat').selectOption({ index: 1 });
  await press(page, 'Lanjut');
  await expectResult(page, BASELINE.servis);
});

test('konsultasi: tiga kartu bergambar, tanpa gulir samping di HP', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const cards = page.getByRole('main').locator('button[aria-pressed]');
  await expect(cards).toHaveCount(3);
  for (const card of await cards.all()) {
    const photo = card.locator('img');
    await photo.scrollIntoViewIfNeeded();
    await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await expect(page.locator('body')).not.toContainText(/wizard/i);
});

test('konsultasi di HP: pertanyaan baru terlihat setelah menekan Lanjut', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('main').getByRole('button', { name: 'Lanjut', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Berapa budget Anda?' })).toBeInViewport();
});
