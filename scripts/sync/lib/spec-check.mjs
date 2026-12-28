// Pemeriksaan spesifikasi paket: membandingkan bagian "Spesifikasi" di deskripsi listing Tokopedia
// dengan spesifikasi tetap di src/lib/store-packages.ts (CPU, RAM, SSD, VGA).
// Hanya melaporkan perbedaan; tidak pernah menimpa dan tidak memblokir sinkron.

const CATEGORIES = ['cpu', 'ram', 'ssd', 'gpu'];
const LABEL = { cpu: 'Prosesor', ram: 'RAM', ssd: 'SSD', gpu: 'VGA' };

/** Paket dari sumber store-packages.ts: [{ listingId, slug, specs: {cpu, ram, ssd, gpu} }]. */
export function parseStorePackages(source) {
  const parts = source.split(/listingId:\s*'/).slice(1);
  return parts.map((part) => {
    const listingId = part.match(/^(\d+)'/)?.[1];
    const slug = part.match(/slug:\s*'([^']+)'/)?.[1];
    const specs = {};
    for (const category of CATEGORIES) {
      const m = part.match(new RegExp(`\\b${category}:\\s*'([^']*)'`));
      if (m) specs[category] = m[1];
    }
    return { listingId, slug, specs };
  }).filter((p) => p.listingId);
}

/** Baris "- ..." di bawah judul "Spesifikasi" pada deskripsi listing. */
export function specLines(description) {
  const lines = String(description || '').split(/\r?\n/);
  const start = lines.findIndex((l) => /^\s*spesifikasi\b/i.test(l));
  if (start < 0) return [];
  const out = [];
  for (const raw of lines.slice(start + 1)) {
    const line = raw.trim();
    if (!line) { if (out.length) break; else continue; }
    if (!line.startsWith('-')) break;
    out.push(line.replace(/^-+\s*/, ''));
  }
  return out;
}

const CPU_RE = /(?:\bi[3579][\s-]?\d{4,5}[a-z]{0,2}\b|ultra\s?[3579]\s?\d{3}[a-z]{0,2}\b|ryzen\s?[3579]\s?\d{4}[a-z0-9]{0,3}\b)/gi;
const GPU_RE = /(?:\b(?:rtx|gtx|rx|arc)\s?\d{3,4}(?:\s?(?:ti|xt|super))?\b|uhd\D{0,16}\d{3})/gi;

const norm = (text) => text.toLowerCase().replace(/[\s-]+/g, '');

function maxSize(text) {
  const sizes = [...text.matchAll(/(\d+)\s?(gb|tb)\b/gi)].map((m) => (m[2].toLowerCase() === 'tb' ? Number(m[1]) * 1024 : Number(m[1])));
  return sizes.length ? Math.max(...sizes) : null;
}

/** Token pembanding satu kategori dari satu baris teks. */
export function tokens(category, text) {
  const set = new Set();
  const t = String(text || '');
  if (category === 'cpu') for (const m of t.matchAll(CPU_RE)) set.add(norm(m[0]));
  if (category === 'gpu') {
    for (const m of t.matchAll(GPU_RE)) set.add(norm(m[0]).replace(/^uhd.*?(\d{3})$/, 'uhd$1'));
    const size = maxSize(t);
    if (size && !set.has('uhd730') && ![...set].some((x) => x.startsWith('uhd'))) set.add(`${size}gb`);
  }
  if (category === 'ram') {
    const size = maxSize(t);
    if (size) set.add(`${size}gb`);
    const ddr = t.match(/\bddr([3-5])\b/i);
    if (ddr) set.add(`ddr${ddr[1]}`);
  }
  if (category === 'ssd') {
    const size = maxSize(t);
    if (size) set.add(size >= 1024 ? `${size / 1024}tb` : `${size}gb`);
  }
  return set;
}

const FINDERS = {
  cpu: (l) => new RegExp(CPU_RE.source, 'i').test(l),
  ram: (l) => /\b(ram|memory|memori)\b/i.test(l) && !/motherboard|mobo|kapasitas/i.test(l),
  ssd: (l) => /\b(ssd|nvme|m\.2)\b/i.test(l) && !/motherboard|mobo/i.test(l),
  gpu: (l) => /\b(vga|graphic|graphics|rtx|gtx|rx\s?\d)/i.test(l) && !/motherboard|mobo/i.test(l),
};

const same = (a, b) => a.size === b.size && [...a].every((x) => b.has(x));

/**
 * @param packages hasil parseStorePackages
 * @param descriptionOf (listingId) => deskripsi listing atau undefined
 * @returns {{mismatches: string[], unreadable: string[], checked: number}}
 */
export function compareSpecs(packages, descriptionOf) {
  const mismatches = [];
  const unreadable = [];
  let checked = 0;
  for (const pkg of packages) {
    const description = descriptionOf(pkg.listingId);
    const lines = specLines(description);
    if (!description) { unreadable.push(`${pkg.slug}: deskripsi listing belum diambil`); continue; }
    if (!lines.length) { unreadable.push(`${pkg.slug}: deskripsi listing tidak memuat bagian Spesifikasi`); continue; }
    checked += 1;
    for (const category of CATEGORIES) {
      const own = pkg.specs[category];
      if (!own) continue;
      const line = lines.find(FINDERS[category]);
      if (!line) { unreadable.push(`${pkg.slug}: baris ${LABEL[category]} tidak ditemukan di deskripsi listing`); continue; }
      const a = tokens(category, own);
      const b = tokens(category, line);
      if (!a.size || !b.size) continue;
      // Jenis DDR hanya dibandingkan bila kedua sisi menyebutnya; listing sering tidak menulisnya.
      if (category === 'ram' && (![...a].some((x) => x.startsWith('ddr')) || ![...b].some((x) => x.startsWith('ddr')))) {
        for (const x of [...a]) if (x.startsWith('ddr')) a.delete(x);
        for (const x of [...b]) if (x.startsWith('ddr')) b.delete(x);
      }
      if (!same(a, b)) mismatches.push(`${pkg.slug}: ${LABEL[category]} situs "${own}" berbeda dari listing "${line}"`);
    }
  }
  return { mismatches, unreadable, checked };
}
