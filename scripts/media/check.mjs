// Memeriksa src/lib/media/slots.json. Jalankan: npm run media:check
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateSlots, videoFiles } from './validate-slots.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'lib', 'media', file), 'utf8'));

/** Anggaran ukuran video (byte) per layar dan format. */
const VIDEO_BUDGET = {
  mobile: { webm: 400_000, mp4: 650_000 },
  desktop: { webm: 700_000, mp4: 1_100_000 },
};

const slots = read('slots.json');
const manifest = read('manifest.json');
const errors = validateSlots(slots, manifest);

for (const url of Object.keys(manifest)) {
  if (!fs.existsSync(path.join(ROOT, 'public', url))) errors.push(`file hilang: ${url}`);
}

for (const slot of Object.values(slots)) {
  for (const { url, screen, format } of videoFiles(slot)) {
    const file = path.join(ROOT, 'public', url);
    if (!fs.existsSync(file)) errors.push(`video hilang: ${url}`);
    else if (fs.statSync(file).size > VIDEO_BUDGET[screen][format]) errors.push(`video melebihi anggaran: ${url}`);
  }
}

if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`slot gambar: ${Object.keys(slots).length} valid`);
