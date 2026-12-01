// Membuat gambar cadangan "Bedah PC" dan "Isi paket" dari model 3D yang sama dengan di situs.
// Pakai: `node scripts/capture-3d-poster.mjs`, lalu `npm run media:build`. Tidak perlu menjalankan situs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, '..', 'public', 'images', '3d');
fs.mkdirSync(out, { recursive: true });

const bundle = await build({
  entryPoints: [path.join(here, 'poster', 'still.ts')],
  bundle: true,
  format: 'iife',
  globalName: 'poster',
  write: false,
});

const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu'] });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));

for (const mode of ['rakit', 'cleaning', 'upgrade', 'isi']) {
  await page.setContent('<!doctype html><meta charset="utf-8">');
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const result = await page.evaluate((name) => window.poster.renderStill(name, 256), mode);
  const decode = (data) => Buffer.from(data.split(',')[1], 'base64');
  const glow = await sharp(decode(result.glow)).flatten({ background: '#000' }).blur(9).linear(0.42, 0).png().toBuffer();
  const merged = await sharp(decode(result.image)).composite([{ input: glow, blend: 'screen' }]).removeAlpha().png().toBuffer();
  const file = path.join(out, `ilu-bedah-pc-${mode}.webp`);
  const info = await sharp(merged).resize({ width: 1200 }).webp({ quality: 80, effort: 6 }).toFile(file);
  console.log(path.basename(file), `${info.width}x${info.height}`, `${Math.round(info.size / 1024)}KB`);
}
await browser.close();
if (errors.length) throw new Error(errors.join(' | '));
