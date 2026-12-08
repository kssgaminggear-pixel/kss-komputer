import { expect, test } from '@playwright/test';

// Fallback Suspense di layout memakai tinggi ini; bila navbar berubah tinggi, sesuaikan keduanya.
const CASES = [
  { width: 412, height: 823, top: 57 },
  { width: 700, height: 900, top: 89 },
  { width: 768, height: 900, top: 89 },
  { width: 1440, height: 900, top: 138 },
];

for (const { width, height, top } of CASES) {
  test(`konten dimulai ${top}px dari atas di lebar ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/', { waitUntil: 'networkidle' });
    const mainTop = await page.evaluate(
      () => (document.querySelector('main#konten') as HTMLElement).getBoundingClientRect().top + window.scrollY,
    );
    expect(Math.round(mainTop)).toBe(top);
  });
}
