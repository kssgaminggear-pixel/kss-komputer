/**
 * Pesan WhatsApp, tidak termasuk dan langkah kerja jasa, blok beranda, slot gambar, nama status (WP B6).
 * Butuh server `next dev` (mode lokal) dengan akun uji: AUDIT_BASE_URL, ADMIN_TEST_EMAIL,
 * ADMIN_TEST_PASSWORD. Menulis ke database lokal; pakai database sekali pakai. Nilai uji rekaan.
 */
import { expect, test, type Page } from '@playwright/test';

const EMAIL = process.env.ADMIN_TEST_EMAIL;
const PASSWORD = process.env.ADMIN_TEST_PASSWORD;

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

const SERVICE = '/jasa/deep-cleaning-repaste';

test.describe('tampilan awal publik tidak berubah', () => {
  test('tombol WhatsApp, langkah kerja, tidak termasuk, dan info toko memakai teks lama', async ({ page }) => {
    await page.goto(SERVICE);
    const ask = page.getByRole('link', { name: 'Tanya teknisi' }).first();
    const href = (await ask.getAttribute('href')) ?? '';
    expect(decodeURIComponent(href.split('text=')[1])).toBe('Halo KSS Komputer, saya ingin tanya layanan: *Deep Cleaning + Repaste*'.replace('Deep Cleaning + Repaste', await page.locator('h1').innerText()));
    await page.getByRole('tab', { name: 'Proses' }).click();
    for (const step of ['Konfirmasi jadwal & keluhan via WhatsApp', 'Pemeriksaan awal dan estimasi biaya', 'Pengerjaan oleh teknisi + quality check', 'Serah terima dan laporan hasil']) {
      await expect(page.getByText(step)).toBeVisible();
    }
    await page.goto('/');
    await expect(page.getByText('Stress test 24 jam').first()).toBeVisible();
    await expect(page.getByText('Garansi distributor').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Konsultasi', level: 3 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Ambil / kirim', level: 3 })).toBeVisible();
    // Akun pelanggan mati di build tanpa CUSTOMER_ACCOUNTS; halaman ini 404 lalu.
    const forgot = await page.goto('/akun/lupa-sandi');
    if (!(await page.getByRole('link', { name: 'Hubungi admin' }).count()) && forgot) return;
    const wa = (await page.getByRole('link', { name: 'Hubungi admin' }).getAttribute('href')) ?? '';
    expect(decodeURIComponent(wa.split('text=')[1])).toBe('Halo KSS Komputer, saya lupa sandi akun. Mohon kirim tautan atur sandi.');
  });
});

test.describe('editor admin', () => {
  test.skip(!EMAIL || !PASSWORD, 'Akun uji tidak diisi');

  test('layar baru rapi di desktop dan HP', async ({ page }) => {
    await signIn(page);
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      for (const target of ['/admin/konten/pesan-wa', '/admin/konten/blok-beranda', '/admin/konten/status', '/admin/media/slot', '/admin/media', '/admin/katalog/jasa/deep-cleaning-repaste']) {
        await page.goto(target);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, `${target} @${width}`).toBeLessThanOrEqual(1);
      }
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/admin');
    for (const name of ['Pesan WhatsApp', 'Blok beranda', 'Nama status', 'Slot gambar']) {
      await expect(page.getByRole('link', { name: new RegExp(name) }).first()).toBeVisible();
    }
  });

  test('pesan WhatsApp: placeholder wajib, lalu tayang di tombol jasa dan akun', async ({ page }) => {
    await signIn(page);
    await page.goto('/admin/konten/pesan-wa');
    await page.waitForLoadState('networkidle');
    const field = page.getByLabel('Tanya layanan');
    await expect(async () => {
      await field.fill('Halo tanpa nama layanan');
      await expect(page.getByText('Wajib memuat {layanan}.').first()).toBeVisible();
    }).toPass();
    await expect(page.getByRole('button', { name: 'Terbitkan' })).toBeDisabled();
    await field.fill('Uji B6: tanya {layanan}');
    await page.getByLabel('Lupa sandi').fill('Uji B6: lupa sandi');
    await publish(page);

    await eventually(page, SERVICE, async () => {
      const href = (await page.getByRole('link', { name: 'Tanya teknisi' }).first().getAttribute('href')) ?? '';
      expect(decodeURIComponent(href.split('text=')[1])).toMatch(/^Uji B6: tanya /);
    });
    await eventually(page, '/akun/lupa-sandi', async () => {
      const href = (await page.getByRole('link', { name: 'Hubungi admin' }).getAttribute('href')) ?? '';
      expect(decodeURIComponent(href.split('text=')[1])).toBe('Uji B6: lupa sandi');
    });
  });

  test('jasa: tidak termasuk dan langkah kerja tayang di halaman jasa', async ({ page }) => {
    await signIn(page);
    await page.goto('/admin/katalog/jasa/deep-cleaning-repaste');
    await page.waitForLoadState('networkidle');
    await page.getByLabel('Yang tidak termasuk, satu per baris').fill('Penggantian kipas rusak\nPerbaikan motherboard');
    await page.getByLabel('Langkah kerja, satu per baris').fill('Cek suhu awal\nBongkar dan bersihkan\nGanti thermal paste\nUji suhu akhir');
    await page.getByRole('button', { name: /^Simpan/ }).click();
    await expect(page.getByText(/Tersimpan/)).toBeVisible({ timeout: 60_000 });

    await eventually(page, SERVICE, async () => {
      await page.getByRole('tab', { name: 'Proses' }).click();
      await expect(page.getByText('Ganti thermal paste', { exact: true })).toBeVisible();
      await expect(page.getByText('Konfirmasi jadwal & keluhan via WhatsApp')).toHaveCount(0);
      await page.getByRole('tab', { name: 'Rincian' }).click();
      await page.getByText('Yang tidak termasuk').click();
      await expect(page.getByText('Penggantian kipas rusak')).toBeVisible();
    });
  });

  test('blok beranda: info toko dan alur pengerjaan bisa diubah', async ({ page }) => {
    await signIn(page);
    await page.goto('/admin/konten/blok-beranda');
    await page.waitForLoadState('networkidle');
    const trust = page.getByRole('group', { name: 'Info toko (di bawah hero)' }).getByLabel('Judul').first();
    const process = page.getByRole('group', { name: 'Alur pengerjaan' }).getByLabel('Judul').first();
    await expect(async () => {
      await trust.fill('Uji info toko B6');
      await process.fill('Langkah uji B6');
      await expect(process).toHaveValue('Langkah uji B6');
    }).toPass();
    await publish(page);
    await eventually(page, '/', async () => {
      await expect(page.getByText('Uji info toko B6').first()).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Langkah uji B6', level: 3 })).toBeVisible();
    });
  });

  test('nama status: tahap tracking berganti nama di Cek pesanan dan admin', async ({ page }) => {
    await signIn(page);
    await page.goto('/admin/konten/status');
    await page.waitForLoadState('networkidle');
    await page.getByLabel('Bawaan: Dikerjakan').fill('Sedang dibongkar');
    await page.getByLabel('Bawaan: Menunggu pembayaran').fill('Belum dibayar');
    await publish(page);
    await eventually(page, '/admin/pesanan', async () => {
      await expect(page.getByRole('link', { name: 'Belum dibayar' })).toBeVisible();
    });
    await eventually(page, '/admin/servis', async () => {
      await expect(page.getByRole('link', { name: 'Sedang dibongkar' })).toBeVisible();
    });
  });

  test('slot gambar: pilih gambar bawaan situs untuk satu slot lalu tayang', async ({ page }) => {
    await signIn(page);
    await page.goto('/admin/media/slot');
    await page.waitForLoadState('networkidle');
    const row = page.getByRole('listitem').filter({ hasText: 'home.konsultasi' }).first();
    await expect(row.locator('[data-media-spec]')).toContainText('1920 × 1080 px (16:9)');
    await row.getByRole('button', { name: 'Ganti gambar' }).click();
    await page.getByRole('tab', { name: /Bawaan/ }).click().catch(() => undefined);
    // Pustaka menampilkan ukuran tiap gambar dan tanda rasio yang pas.
    await expect(page.getByRole('dialog').locator('[data-media-spec]')).toBeVisible();
    await expect(page.getByRole('dialog').getByText('Pas').first()).toBeVisible();
    await page.getByRole('dialog').getByRole('button').filter({ has: page.locator('img') }).nth(3).click();
    await expect(row.getByText('Diganti')).toBeVisible();
    await publish(page);
    await eventually(page, '/', async () => {
      const image = page.locator('section[aria-labelledby="alur-kerja"] ol li').first().locator('img').first();
      await expect(image).toBeVisible();
      expect(await image.evaluate((node: HTMLImageElement) => node.naturalWidth)).toBeGreaterThan(0);
    });
  });
});
