import { expect, test, type Page } from '@playwright/test';

const PHONE = { width: 390, height: 844 };

const carousel = (page: Page) => page.locator('[aria-roledescription="carousel"]:visible');
const firstSlide = (page: Page) => carousel(page).locator('#hero-slide-0');
const video = (page: Page) => firstSlide(page).locator('video');
const state = (page: Page) =>
  video(page).evaluate((el: HTMLVideoElement) => ({ paused: el.paused, time: el.currentTime }));

/** Jaringan dan perangkat dibuat pasti agar tidak bergantung pada mesin penguji. */
async function fakeDevice(page: Page, hints: { saveData?: boolean; effectiveType?: string } = {}) {
  await page.addInitScript((connection) => {
    Object.defineProperty(navigator, 'connection', { configurable: true, value: connection });
    Object.defineProperty(navigator, 'deviceMemory', { configurable: true, value: 8 });
    Object.defineProperty(navigator, 'hardwareConcurrency', { configurable: true, value: 8 });
  }, { saveData: false, effectiveType: '4g', ...hints });
}

test('video hero: baru dibuat setelah halaman dimuat, berputar di atas gambar, label tetap tampil', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await fakeDevice(page);
  await page.addInitScript(() => {
    const log = window as unknown as { __videoEarly: boolean };
    log.__videoEarly = false;
    new MutationObserver(() => {
      if (document.readyState !== 'complete' && document.querySelector('video')) log.__videoEarly = true;
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto('/', { waitUntil: 'load' });

  await expect(video(page)).toHaveAttribute('preload', 'none');
  await expect.poll(async () => (await state(page)).time, { timeout: 15_000 }).toBeGreaterThan(0.2);
  expect(await page.evaluate(() => (window as unknown as { __videoEarly: boolean }).__videoEarly)).toBe(false);
  await expect(video(page)).toHaveCSS('opacity', '1');
  expect(await video(page).evaluate((el: HTMLVideoElement) => [el.muted, el.loop, el.videoWidth > 0])).toEqual([
    true,
    true,
    true,
  ]);

  const poster = firstSlide(page).locator('img').first();
  expect(await poster.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  const [posterBox, videoBox] = [await poster.boundingBox(), await video(page).boundingBox()];
  expect(videoBox).toEqual(posterBox);
  expect(await video(page).evaluate((el) => getComputedStyle(el).objectPosition)).toBe(
    await poster.evaluate((el) => getComputedStyle(el).objectPosition)
  );
  await expect(firstSlide(page).getByText('Ilustrasi', { exact: true })).toBeVisible();
});

test('video hero: layar desktop memakai klip desktop yang menindih gambar dengan tepat', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await fakeDevice(page);
  const requested: string[] = [];
  page.on('request', (request) => request.url().includes('/videos/') && requested.push(new URL(request.url()).pathname));
  await page.goto('/', { waitUntil: 'load' });
  // Di layar lebar slide servis bisa bukan slide pertama; pastikan slide itu yang tampil.
  await expect.poll(async () => (await state(page)).time, { timeout: 15_000 }).toBeGreaterThan(0.2);
  await expect(video(page)).toHaveCSS('opacity', '1');
  expect(new Set(requested)).toEqual(new Set(['/videos/ilu-hero-servis-d-v2.mp4']));

  const poster = firstSlide(page).locator('img').first();
  expect(await video(page).boundingBox()).toEqual(await poster.boundingBox());
  expect(await video(page).evaluate((el) => getComputedStyle(el).objectPosition)).toBe(
    await poster.evaluate((el) => getComputedStyle(el).objectPosition)
  );
  // Rasio klip sama dengan gambar agar tidak meloncat saat video muncul.
  const ratio = await video(page).evaluate((el: HTMLVideoElement) => el.videoWidth / el.videoHeight);
  expect(Math.abs(ratio - 2160 / 1206)).toBeLessThan(0.005);
  await expect(firstSlide(page).getByText('Ilustrasi', { exact: true })).toBeVisible();
});

test('video hero: di tablet tegak gambar berada di bagian atas, terpisah dari teks', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'load' });
  const slide = (await firstSlide(page).boundingBox())!;
  const media = (await firstSlide(page).locator('[data-hero-media]').boundingBox())!;
  expect(media.height / slide.height).toBeLessThan(0.63);

  await page.setViewportSize({ width: 1024, height: 768 });
  const wide = (await firstSlide(page).locator('[data-hero-media]').boundingBox())!;
  expect(Math.abs(wide.height - (await firstSlide(page).boundingBox())!.height)).toBeLessThan(1);
});

test('video hero: berjalan sendiri tanpa tombol dan berhenti saat slide berganti', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await fakeDevice(page);
  await page.goto('/', { waitUntil: 'load' });
  await expect.poll(async () => (await state(page)).paused, { timeout: 15_000 }).toBe(false);

  await expect(carousel(page).getByRole('button', { name: /putar otomatis|jeda putar/i })).toHaveCount(0);

  await carousel(page).locator('button[aria-controls="hero-slide-1"]').click();
  await expect.poll(async () => (await state(page)).paused).toBe(true);
});

test('video hero: tiap slide punya klip sendiri dan mulai dari awal saat tampil lagi', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await fakeDevice(page);
  await page.goto('/', { waitUntil: 'load' });
  await expect.poll(async () => (await state(page)).time, { timeout: 15_000 }).toBeGreaterThan(1);

  for (const [index, name] of [[1, 'rakit'], [2, 'rawat']] as const) {
    await carousel(page).locator(`button[aria-controls="hero-slide-${index}"]`).click();
    const clip = carousel(page).locator(`#hero-slide-${index} video`);
    await expect.poll(() => clip.evaluate((el: HTMLVideoElement) => el.currentTime), { timeout: 15_000 }).toBeGreaterThan(0.2);
    expect(await clip.evaluate((el: HTMLVideoElement) => el.currentSrc)).toContain(`ilu-hero-${name}-m-v1.mp4`);
  }
  // Slide pertama sudah tersembunyi lebih dari 500 ms, jadi posisinya kembali ke awal.
  await expect.poll(async () => (await state(page)).time).toBe(0);
});

for (const scenario of [
  { name: 'gerak dikurangi', motion: 'reduce' as const, hints: {}, size: PHONE },
  { name: 'hemat data', motion: 'no-preference' as const, hints: { saveData: true }, size: PHONE },
  { name: 'jaringan 3g', motion: 'no-preference' as const, hints: { effectiveType: '3g' }, size: PHONE },
  { name: 'layar desktop dengan gerak dikurangi', motion: 'reduce' as const, hints: {}, size: { width: 1440, height: 900 } },
]) {
  test(`video hero: ${scenario.name} tetap gambar diam tanpa unduhan video`, async ({ page }) => {
    await page.setViewportSize(scenario.size);
    await page.emulateMedia({ reducedMotion: scenario.motion });
    await fakeDevice(page, scenario.hints);
    const requested: string[] = [];
    page.on('request', (request) => request.url().includes('/videos/') && requested.push(request.url()));
    await page.goto('/', { waitUntil: 'networkidle' });
    // Lebih lama dari batas tunggu requestIdleCallback (3 detik).
    await page.waitForTimeout(3800);
    await expect(page.locator('video')).toHaveCount(0);
    expect(requested).toEqual([]);
    await expect(firstSlide(page).locator('img').first()).toBeAttached();
  });
}

for (const size of [PHONE, { width: 1440, height: 900 }]) {
  test(`video hero: gerak dikurangi bisa memutar lewat tombol di lebar ${size.width}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await fakeDevice(page);
    const requested: string[] = [];
    page.on('request', (request) => request.url().includes('/videos/') && requested.push(request.url()));
    await page.goto('/', { waitUntil: 'networkidle' });
    const play = carousel(page).getByRole('button', { name: 'Putar video' });
    await expect(play).toBeVisible();
    expect(requested).toEqual([]);
    await expect(page.locator('video')).toHaveCount(0);

    await play.click();
    await expect.poll(async () => (await state(page)).time, { timeout: 15_000 }).toBeGreaterThan(0.2);
    await expect(video(page)).toHaveCSS('opacity', '1');
    await carousel(page).getByRole('button', { name: 'Jeda video' }).click();
    await expect.poll(async () => (await state(page)).paused).toBe(true);

    await play.click();
    await expect.poll(async () => (await state(page)).paused).toBe(false);
    // Pindah slide menghentikan video; kembali ke slide awal tidak memutarnya sendiri.
    await carousel(page).locator('button[aria-controls="hero-slide-1"]').click();
    await expect.poll(async () => (await state(page)).paused).toBe(true);
    // Slide berikutnya juga bervideo: tombol tetap ditawarkan, tetapi klipnya tidak berjalan sendiri.
    await expect(play).toBeVisible();
    await expect(carousel(page).locator('#hero-slide-1 video[autoplay]')).toHaveCount(0);
    expect(await page.locator('video').evaluateAll((list) => list.every((el) => (el as HTMLVideoElement).paused))).toBe(true);
    await carousel(page).locator('button[aria-controls="hero-slide-0"]').click();
    await expect(play).toBeVisible();
    expect((await state(page)).paused).toBe(true);
  });
}

test('video hero: tombol putar tidak ditawarkan saat hemat data', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await fakeDevice(page, { saveData: true });
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(carousel(page).locator('button[aria-controls="hero-slide-0"]')).toBeVisible();
  await expect(carousel(page).getByRole('button', { name: 'Putar video' })).toHaveCount(0);
});

test('video hero: berkas gagal dimuat tetap menampilkan gambar', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await fakeDevice(page);
  let blocked = 0;
  await page.route('**/videos/**', (route) => {
    blocked += 1;
    return route.abort();
  });
  await page.goto('/', { waitUntil: 'load' });
  await expect.poll(() => blocked, { timeout: 15_000 }).toBeGreaterThan(0);
  await expect(page.locator('video')).toHaveCount(0);
  await expect(firstSlide(page).locator('img').first()).toBeAttached();
});
