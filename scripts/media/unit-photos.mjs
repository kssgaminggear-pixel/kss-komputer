/**
 * Potong foto unit dari spanduk templat listing PC Toko (hanya untuk kartu hasil di /paket-rakitan).
 * Keluaran: public/images/unit/<id>.webp (360x360) dan src/lib/catalog/unit-photos.json.
 * Templat 'E' (PC EXPERT, meja kayu) dan 'P' (PRO, latar abu) dipotong dengan kotak tetap;
 * 'F' (all-in-one, mini PC dengan tabel spesifikasi, dll.) memakai spanduk utuh.
 * Jalankan: node scripts/media/unit-photos.mjs [--ids <id,id>]  (hasil perlu dilihat mata sebelum di-commit)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));

const root = path.resolve(here, '..', '..');
const OUT = path.join(root, 'public/images/unit');
const PC_ETALASE = ['20199722', '20199989', '20199931', '21038886', '20199805', '26130646', '38615420'];
const BOX = { E: [0.345, 0.465, 0.635, 0.94], P: [0.05, 0.16, 0.56, 0.73], F: [0, 0, 1, 1] };

async function classify(file) {
  const { data, info } = await sharp(file).resize(120, 120, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
  let wood = 0;
  for (let i = 0; i < data.length; i += info.channels) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    if (r > 100 && r < 210 && g > 60 && g < 140 && b > 30 && b < 110 && r - b > 50 && r - g > 15 && r - g < 70) wood++;
  }
  return wood / (120 * 120) > 0.03 ? 'E' : 'P';
}

async function main() {
  const overrides = JSON.parse(fs.readFileSync(path.join(here, 'unit-photos-full.json'), 'utf8'));
  const products = JSON.parse(fs.readFileSync(path.join(root, 'data/marketplace/products.json'), 'utf8'));
  const list = (Array.isArray(products) ? products : products.products).filter(
    (p) => p.image && p.etalaseIds.some((e) => PC_ETALASE.includes(String(e))),
  );
  fs.mkdirSync(OUT, { recursive: true });
  const done = [];
  for (const p of list) {
    const file = path.join(root, 'public', p.image);
    if (!fs.existsSync(file)) continue;
    const meta = await sharp(file).metadata();
    const t = overrides.includes(p.id) ? 'F' : await classify(file);
    const b = BOX[t];
    await sharp(file)
      .extract({ left: Math.round(b[0] * meta.width), top: Math.round(b[1] * meta.height), width: Math.round((b[2] - b[0]) * meta.width), height: Math.round((b[3] - b[1]) * meta.height) })
      .resize(360, 360, { fit: 'contain', background: '#ffffff' })
      .webp({ quality: 82 })
      .toFile(path.join(OUT, `${p.id}.webp`));
    done.push(p.id);
  }
  fs.writeFileSync(path.join(root, 'src/lib/catalog/unit-photos.json'), JSON.stringify(done.sort(), null, 2) + '\n');
  console.log(`${done.length} foto unit`);
}
main();
