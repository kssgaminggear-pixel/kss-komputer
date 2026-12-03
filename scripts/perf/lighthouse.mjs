// Mengukur halaman utama dengan Lighthouse (profil HP) dan menolak bila melewati anggaran.
// Pemakaian: jalankan situs (`npm run build && npm start`), lalu `npm run perf:lighthouse`.
// PERF_BASE_URL mengganti alamat dasar. PERF_REPORT=1 menyimpan laporan JSON ke out/perf/ (tidak di-commit).
import fs from 'node:fs';
import path from 'node:path';
import * as chromeLauncher from 'chrome-launcher';
import lighthouse from 'lighthouse';

const BASE = (process.env.PERF_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const PAGES = ['/', '/paket-rakitan', '/toko', '/jasa', '/konsultasi'];

// Anggaran: hasil terukur 2026-12-03 di build lokal dan di mesin CI GitHub (paling buruk: skor 0,92, LCP 3,85 s,
// TBT 208 ms). Transfer memperhitungkan video hero HP (sekitar 630 KB) yang dimuat saat gerak tidak dikurangi.
// Catatan: di PC yang animasinya dimatikan Chrome melapor gerak dikurangi, video tidak dimuat, dan transfer jauh lebih kecil.
// Pelajaran dari lari CI 2026-12-03:
// - color-contrast pada .kss-spec-pill/.kss-label/.kss-tag di CI adalah positif palsu: warna terukur saat kartu masih
//   memudar masuk (animasi .kss-depth-in berbasis gulir). CSS aslinya zinc-700 di atas putih, kontras sekitar 10:1.
// - TBT di mesin GitHub sangat berfluktuasi (208 ms sampai 1398 ms untuk halaman yang sama). Sebelum langkah CI dijadikan
//   pemblokir, ukur beberapa kali dan pakai median, atau hapus TBT dari syarat gagal.
const BUDGET = {
  performance: 0.85, // skor 0-1
  accessibility: 0.95,
  lcpMs: 4000,
  cls: 0.05,
  tbtMs: 300,
  transferKb: 1500,
};

/** Penyebab yang layak dicatat di log, agar selisih antar mesin bisa ditelusuri. */
function diagnose(lhr, row) {
  const notes = [];
  if (row.cls > 0.01) {
    const items = lhr.audits['layout-shifts']?.details?.items ?? [];
    for (const item of items.slice(0, 4)) {
      const node = item.node?.selector || item.node?.snippet?.slice(0, 80) || '?';
      notes.push(`pergeseran ${Number(item.score).toFixed(3)} pada ${node}`);
    }
  }
  if (row.a11y < 1) {
    const failed = Object.values(lhr.audits)
      .filter((a) => lhr.categories.accessibility.auditRefs.some((ref) => ref.id === a.id) && a.score === 0)
      .map((a) => a.id);
    if (failed.length) notes.push(`a11y gagal: ${failed.join(', ')}`);
    for (const id of failed) {
      const items = lhr.audits[id].details?.items ?? [];
      for (const item of items.slice(0, 3)) {
        const node = item.node?.selector || item.node?.snippet?.slice(0, 70) || '?';
        const why = (item.node?.explanation || '').replace(/\s+/g, ' ').slice(0, 160);
        notes.push(`  ${id}: ${node} ${why}`);
      }
    }
  }
  return notes;
}

const chrome = await chromeLauncher.launch({ chromeFlags: ['--headless=new', '--no-sandbox'] });
const rows = [];
const failures = [];
try {
  for (const route of PAGES) {
    const result = await lighthouse(
      `${BASE}${route}`,
      { port: chrome.port, output: 'json', logLevel: 'error', onlyCategories: ['performance', 'accessibility'] },
    );
    const lhr = result.lhr;
    const audit = (id) => lhr.audits[id]?.numericValue ?? NaN;
    const row = {
      route,
      score: lhr.categories.performance.score ?? 0,
      a11y: lhr.categories.accessibility.score ?? 0,
      lcpMs: audit('largest-contentful-paint'),
      cls: audit('cumulative-layout-shift'),
      tbtMs: audit('total-blocking-time'),
      transferKb: audit('total-byte-weight') / 1024,
    };
    rows.push(row);
    row.notes = diagnose(lhr, row);
    if (process.env.PERF_REPORT) {
      fs.mkdirSync('out/perf', { recursive: true });
      fs.writeFileSync(path.join('out/perf', `${route === '/' ? 'home' : route.slice(1)}.json`), result.report);
    }
    const bad = [];
    if (row.score < BUDGET.performance) bad.push(`skor ${row.score.toFixed(2)} < ${BUDGET.performance}`);
    if (row.a11y < BUDGET.accessibility) bad.push(`a11y ${row.a11y.toFixed(2)} < ${BUDGET.accessibility}`);
    if (!(row.lcpMs <= BUDGET.lcpMs)) bad.push(`LCP ${Math.round(row.lcpMs)} ms > ${BUDGET.lcpMs}`);
    if (!(row.cls <= BUDGET.cls)) bad.push(`CLS ${row.cls.toFixed(3)} > ${BUDGET.cls}`);
    if (!(row.tbtMs <= BUDGET.tbtMs)) bad.push(`TBT ${Math.round(row.tbtMs)} ms > ${BUDGET.tbtMs}`);
    if (!(row.transferKb <= BUDGET.transferKb)) bad.push(`transfer ${Math.round(row.transferKb)} KB > ${BUDGET.transferKb}`);
    if (bad.length) failures.push(`${route}: ${bad.join('; ')}`);
  }
} finally {
  await chrome.kill();
}

console.log('halaman'.padEnd(16), 'skor', 'a11y', ' LCP(ms)', '  CLS ', ' TBT(ms)', ' transfer(KB)');
for (const r of rows) {
  console.log(
    r.route.padEnd(16),
    r.score.toFixed(2).padStart(4),
    r.a11y.toFixed(2).padStart(4),
    String(Math.round(r.lcpMs)).padStart(8),
    r.cls.toFixed(3).padStart(6),
    String(Math.round(r.tbtMs)).padStart(8),
    String(Math.round(r.transferKb)).padStart(13),
  );
}
for (const r of rows) for (const note of r.notes ?? []) console.log(`  ${r.route}: ${note}`);
if (failures.length) {
  console.error('\n[perf] Melewati anggaran:\n- ' + failures.join('\n- '));
  process.exit(1);
}
console.log('\n[perf] Semua halaman dalam anggaran.');
