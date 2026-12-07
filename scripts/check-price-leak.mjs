/**
 * Guard zero part-price leak (AGENTS.md §1.1).
 *
 * Memeriksa dua tempat yang sampai ke browser:
 *  1. `.next/static`     : bundle client (tidak boleh ada nominal harga literal).
 *  2. `.next/server/app` : HTML dan payload RSC hasil prerender.
 *
 * `priceIdr` (harga produk eceran Toko) hanya boleh ada di /toko (termasuk data /api/toko-index) dan beranda.
 *
 *  3. Kode penawaran publik (`src/app/penawaran`, `src/lib/quotes`): dirender per permintaan,
 *     jadi dijaga lewat larangan mengimpor data harga part atau katalog internal.
 *
 * Batasan: halaman yang dirender saat request (tanpa file prerender) tidak
 * terpindai di sini. Bentuk DTO-nya dijaga oleh unit test sanitizer.
 *
 * Jalankan setelah `npm run build`, atau lewat CI.
 */
import fs from 'node:fs';
import path from 'node:path';

const STATIC_ROOT = path.resolve(process.cwd(), '.next', 'static');
const SERVER_ROOT = path.resolve(process.cwd(), '.next', 'server', 'app');

const STATIC_EXTENSIONS = new Set(['.js', '.mjs', '.json']);
/** Keluaran prerender saja; `.js` di folder server adalah kode yang tidak dikirim ke browser. */
const PRERENDER_FILE = /\.(html|rsc|body|meta)$/;

const STATIC_FORBIDDEN = [
  { label: 'costPrice literal', pattern: /costPrice"?\s*:\s*\d/ },
  { label: 'sellPrice literal', pattern: /sellPrice"?\s*:\s*\d/ },
  { label: 'retailPrice literal', pattern: /retailPrice"?\s*:\s*\d/ },
];

const SERVER_FORBIDDEN = [
  { label: 'field costPrice', pattern: /"costPrice"\s*:/ },
  { label: 'field sellPrice', pattern: /"sellPrice"\s*:/ },
  { label: 'field retailPrice', pattern: /"retailPrice"\s*:/ },
  // Kategori khusus komponen rakitan tidak boleh membawa harga, di halaman mana pun.
  {
    label: 'harga pada komponen rakitan',
    pattern: /"category":"(?:cpu|motherboard|cooler|ram|gpu|ssd|hdd|psu|case)","(?:retailPrice|originalPrice|price)"/,
  },
];

const STORE_PRICE = { label: 'harga produk Toko di luar /toko dan beranda', pattern: /"priceIdr"\s*:/ };
const STORE_PAGES = /^(index|toko)(\.|\/|$)|^api\/toko-index\./;

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

for (const root of [STATIC_ROOT, SERVER_ROOT]) {
  if (!fs.existsSync(root)) {
    console.error(`[price-guard] folder ${root} tidak ditemukan. Jalankan npm run build dulu.`);
    process.exit(1);
  }
}

const hits = [];

function scan(file, text, rules) {
  for (const { label, pattern } of rules) {
    const match = text.match(pattern);
    if (match) {
      hits.push(`${path.relative(process.cwd(), file)} -> ${label} (${match[0]})`);
    }
  }
}

for (const file of walk(STATIC_ROOT)) {
  if (!STATIC_EXTENSIONS.has(path.extname(file))) continue;
  scan(file, fs.readFileSync(file, 'utf8'), STATIC_FORBIDDEN);
}

let prerendered = 0;
let packagePages = 0;

for (const file of walk(SERVER_ROOT)) {
  const relative = path.relative(SERVER_ROOT, file).split(path.sep).join('/');
  // Area admin dikunci src/proxy.ts dan memang menampilkan harga internal.
  if (!PRERENDER_FILE.test(relative) || /^admin(\.|\/|$)/.test(relative)) continue;

  prerendered += 1;
  if (relative.startsWith('paket-rakitan/')) packagePages += 1;

  // Payload RSC di dalam HTML meng-escape tanda kutip; samakan dulu bentuknya.
  const text = fs.readFileSync(file, 'utf8').replace(/\\+"/g, '"');
  scan(file, text, STORE_PAGES.test(relative) ? SERVER_FORBIDDEN : [...SERVER_FORBIDDEN, STORE_PRICE]);
}

// Halaman penawaran dirender per permintaan (kode acak), jadi tak ada berkas prerender untuk dipindai.
// Gantinya: kodenya tidak boleh menyentuh data harga part atau katalog internal sama sekali.
const QUOTE_SOURCES = ['src/app/penawaran', 'src/lib/quotes'];
const QUOTE_FORBIDDEN = /costPrice|sellPrice|retailPrice|server-pricing|server-catalog|mock-data/;
for (const dir of QUOTE_SOURCES) {
  const root = path.resolve(process.cwd(), dir);
  if (!fs.existsSync(root)) continue;
  for (const file of walk(root)) {
    if (!/\.(ts|tsx)$/.test(file)) continue;
    const match = fs.readFileSync(file, 'utf8').match(QUOTE_FORBIDDEN);
    if (match) hits.push(` -> kode penawaran memakai data harga part (${match[0]})`);
  }
}

// Tanpa halaman paket yang terpindai, hasil "bersih" tidak berarti apa-apa.
if (packagePages === 0) {
  console.error('[price-guard] Tidak ada halaman paket hasil prerender yang terpindai. Periksa struktur .next/server/app.');
  process.exit(1);
}

if (hits.length > 0) {
  console.error(`[price-guard] ${hits.length} temuan harga yang tidak boleh publik:`);
  for (const hit of hits.slice(0, 40)) console.error(`  - ${hit}`);
  if (hits.length > 40) console.error(`  ... dan ${hits.length - 40} lainnya`);
  process.exit(1);
}

console.log(`[price-guard] Bersih: paket tanpa harga komponen; harga Toko hanya di /toko dan beranda (${prerendered} file prerender).`);
