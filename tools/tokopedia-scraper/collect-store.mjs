#!/usr/bin/env node
// Mengumpulkan katalog toko KSS sendiri: semua produk lalu keanggotaan tiap etalase.
// Hanya membaca respons yang memang dimuat halaman. Satu tab, jeda 4-8 detik, menunggu daftar produk muncul,
// satu kali muat ulang untuk halaman kosong, jeda dingin bila gagal beruntun, dan satu putaran ulang etalase gagal.
// 403/429/captcha menghentikan run tanpa menulis snapshot (data lama tidak tertimpa).
// Pakai: node collect-store.mjs [--max-loads 140] [--out out/store] [--diagnose] [--limit-etalase N]
// --skip-etalase: mode ringan, hanya 'Semua produk' (batas muat bawaan 30); tanpa itu mode penuh (bawaan 80).
// Keluar 2 = terblokir (403/429/captcha); 3 = dugaan pembatasan laju; 4 = 'Semua produk' tidak lengkap (snapshot ditulis dengan failures).
// --diagnose: hanya 5 muat halaman, mencatat bukti render dan respons ke scripts/sync/.out/diagnose/<waktu>/, tanpa snapshot.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { coolDown, createPacer, isRateLimitMessage, loadGap, reloadGap } from '../../scripts/sync/lib/pacing.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const STORE = 'https://www.tokopedia.com/ksskomputer';

const argv = process.argv.slice(2);
const option = (name, fallback) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : fallback);
const DIAGNOSE = argv.includes('--diagnose');
const SKIP_ETALASE = argv.includes('--skip-etalase');
const MODE = SKIP_ETALASE ? 'light' : 'full';
const MAX_LOADS = DIAGNOSE ? 5 : Number(option('--max-loads', SKIP_ETALASE ? 30 : 80));
const LIMIT_ETALASE = Number(option('--limit-etalase', 0));
const EVIDENCE = path.resolve(HERE, '../../scripts/sync/.out');
const RUN_STAMP = new Date().toISOString().replace(/[:.]/g, '-');
const OUT = path.resolve(HERE, option('--out', 'out/store'));
const PROFILE = path.join(HERE, '.profile');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const pacer = createPacer();

class Blocked extends Error {}
class RateLimited extends Error {}
class LoadLimit extends Error {}

const digits = (value) => {
  const clean = String(value ?? '').replace(/[^\d]/g, '');
  return clean ? Number(clean) : null;
};

function toRow(item) {
  const url = String(item.product_url || '').split('?')[0];
  const sold = (item.label_groups || []).find((group) => /terjual/i.test(group?.title || ''))?.title || '';
  return {
    id: String(item.product_id || ''),
    name: String(item.name || '').trim(),
    url,
    price: digits(item.price?.text_idr),
    originalPrice: digits(item.campaign?.original_price_fmt),
    rating: Number(item.stats?.averageRating || 0),
    reviewCount: Number(item.stats?.reviewCount || 0),
    soldLabel: sold,
    soldOut: Boolean(item.flags?.isSold),
    preorder: Boolean(item.flags?.isPreorder),
    image: item.primary_image?.original || item.primary_image?.resize300 || '',
  };
}

async function main() {
  const context = await chromium.launchPersistentContext(PROFILE, {
    channel: 'chrome', headless: false, viewport: null, locale: 'id-ID', timezoneId: 'Asia/Jakarta',
    // Opsi uji: nonaktifkan service worker (cache GraphQL Tokopedia) agar halaman selalu meminta data dari jaringan.
    ...(argv.includes('--block-sw') ? { serviceWorkers: 'block' } : {}),
  });
  const evidence = []; // ringkasan per muat, untuk --diagnose dan log
  let gql = [];
  const page = await context.newPage();

  let showcases = [];
  let batch = null;
  let expected = null;
  let blockedStatus = 0;
  let rateLimited = false;
  const pending = new Set();

  page.on('response', (response) => {
    if (!/gql\.tokopedia|graphql/i.test(response.url()) || response.request().method() !== 'POST') return;
    if (response.status() === 403 || response.status() === 429) blockedStatus = response.status();
    const entry = { op: response.url().split('/').filter(Boolean).pop()?.split('?')[0], status: response.status(), read: false, error: '', hasErrors: false, matched: false };
    gql.push(entry);
    const task = (async () => {
      const sent = [].concat(JSON.parse(response.request().postData() || '[]'));
      const body = await response.json();
      entry.read = true;
      entry.hasErrors = [].concat(body).some((part) => Array.isArray(part?.errors) && part.errors.length > 0);
      if ([].concat(body).some((part) => (part?.errors || []).some((e) => isRateLimitMessage(e?.message)))) rateLimited = true;
      entry.op = [].concat(sent).map((part) => part?.operationName).filter(Boolean).join(',') || entry.op;
      for (const [index, part] of [].concat(body).entries()) {
        const list = part?.data?.shopShowcasesByShopID?.result;
        if (Array.isArray(list)) showcases = list;
        const products = part?.data?.GetShopProduct;
        // Halaman etalase juga meminta daftar tanpa filter; hanya respons yang cocok yang dipakai.
        const variables = sent[index]?.variables;
        const matches =
          expected &&
          String(variables?.etalaseId || '') === expected.etalaseId &&
          Number(variables?.page) === expected.page;
        if (matches && Array.isArray(products?.data)) {
          batch = { rows: products.data.map(toRow), hasNext: Boolean(products.links?.next) };
          entry.matched = true;
        }
      }
    })().catch((error) => { entry.error = String(error?.message || error).slice(0, 160); });
    pending.add(task);
    task.finally(() => pending.delete(task));
  });

  let loads = 0;

  /** Membaca daftar produk dan etalase dari cache Apollo yang tertanam di halaman (window.__cache). */
  const readEmbedded = (want) =>
    page.evaluate((target) => {
      const cache = window.__cache;
      const root = cache?.ROOT_QUERY;
      if (!root) return null;
      const resolve = (value, depth = 0) => {
        if (depth > 14) return null;
        if (Array.isArray(value)) return value.map((item) => resolve(item, depth + 1));
        if (value && typeof value === 'object') {
          if (value.type === 'id' && typeof value.id === 'string' && cache[value.id] !== undefined) return resolve(cache[value.id], depth + 1);
          const out = {};
          for (const key of Object.keys(value)) out[key] = resolve(value[key], depth + 1);
          return out;
        }
        return value;
      };
      let items = null;
      let hasNext = false;
      for (const key of Object.keys(root)) {
        if (!key.startsWith('GetShopProduct(')) continue;
        let args;
        try { args = JSON.parse(key.slice('GetShopProduct('.length, -1)); } catch { continue; }
        const filter = args?.filter || {};
        const isAll = target.etalaseId === 'etalase';
        const same = isAll ? !filter.etalaseId : String(filter.etalaseId || '') === target.etalaseId || String(filter.fmenu || '') === target.etalaseId;
        if (Number(filter.page) !== target.page || !same) continue;
        const node = resolve(root[key]);
        if (Array.isArray(node?.data)) {
          items = node.data;
          hasNext = Boolean(node.links?.next);
          break;
        }
      }
      const showcaseKey = Object.keys(root).find((key) => key.startsWith('shopShowcasesByShopID('));
      const showcases = showcaseKey ? resolve(root[showcaseKey])?.result : null;
      return { items, hasNext, showcases: Array.isArray(showcases) ? showcases : null };
    }, want);

  /** Satu percobaan memuat halaman: tunggu hidrasi, gulir hati-hati, tunggu respons produk yang cocok. */
  async function attempt(url) {
    batch = null;
    gql = [];
    let response;
    try {
      response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    } catch (error) {
      // Navigasi gagal/dibatalkan (ERR_ABORTED, timeout, dll.): perlakukan seperti halaman kosong agar bisa diulang.
      console.log(`  navigasi gagal: ${String(error?.message || error).split('\n')[0].slice(0, 120)}`);
      return 0;
    }
    const status = response?.status();
    const text = (await page.evaluate(() => `${document.title} ${document.body?.innerText?.slice(0, 600) || ''}`)).toLowerCase();
    if (status === 403 || status === 429 || /captcha|verifikasi bahwa anda|are you a robot|akses ditolak|access denied|too many requests|unusual traffic/.test(text)) {
      throw new Blocked(`terblokir di ${url} (status ${status})`);
    }
    await page.bringToFront().catch(() => {});
    await page.waitForLoadState('load', { timeout: 20000 }).catch(() => {});
    await sleep(2000); // beri waktu hidrasi sebelum menggulir
    // Halaman yang dilayani dari cache/SSR tidak mengirim permintaan ShopProducts; datanya sudah ada di window.__cache.
    if (!batch) {
      const embedded = await readEmbedded(expected).catch(() => null);
      if (embedded?.items?.length) {
        batch = { rows: embedded.items.map(toRow), hasNext: embedded.hasNext };
        if (embedded.showcases?.length) showcases = embedded.showcases;
        console.log('  (data dibaca dari state halaman)');
      }
    }
    const started = Date.now();
    for (let tick = 0; !batch && Date.now() - started < 25000; tick++) {
      // Gulir bertahap dan tidak melewati 70% tinggi dokumen sebelum daftar produk datang.
      const moved = await page.evaluate(() => {
        const limit = document.documentElement.scrollHeight * 0.7 - window.innerHeight;
        if (window.scrollY < limit) { window.scrollBy(0, 400); return true; }
        return false;
      });
      if (!moved && tick % 5 === 4) await page.evaluate(() => window.scrollTo(0, 0));
      await sleep(moved ? 700 : 1000);
      await Promise.all([...pending]);
      if (blockedStatus) throw new Blocked(`respons ${blockedStatus} di ${url}`);
      if (rateLimited) throw new Blocked(`pembatasan laju dari server di ${url}`);
    }
    return Date.now() - started;
  }

  async function load(url, want, maxRetry = 1) {
    if (loads >= MAX_LOADS) throw new LoadLimit(`batas ${MAX_LOADS} muat tercapai`);
    if (loads > 0) await sleep(loadGap());
    loads += 1;
    expected = want;
    let waited = await attempt(url);
    // Halaman kosong dimuat ulang (2x untuk 'Semua produk', 1x untuk etalase), jeda makin panjang.
    for (let retry = 1; !batch && !DIAGNOSE && retry <= maxRetry && loads < MAX_LOADS; retry++) {
      console.log(`  kosong, memuat ulang setelah jeda (${retry}/${maxRetry})`);
      await sleep(reloadGap() * retry);
      loads += 1;
      waited = await attempt(url);
    }
    if (DIAGNOSE || !batch) await recordEvidence(url, Boolean(batch));
    const verdict = pacer.afterLoad(Boolean(batch));
    if (verdict.action === 'stop') throw new RateLimited('gagal beruntun setelah jeda dingin');
    if (verdict.action === 'cooldown') {
      console.log(`  gagal beruntun: jeda dingin ${Math.round(verdict.waitMs / 1000)} detik`);
      await sleep(verdict.waitMs);
    }
    if (batch) console.log(`  (daftar produk muncul setelah ${Math.round(waited / 1000)} detik)`);
    return batch;
  }
  // Bukti render dan respons: kosong pada run normal, selalu pada --diagnose. Tidak di-commit (.out di-.gitignore).
  async function recordEvidence(url, ok) {
    const dir = path.join(EVIDENCE, DIAGNOSE ? 'diagnose' : 'empty', RUN_STAMP);
    const probe = await page.evaluate(async () => {
      const ticks = await new Promise((resolve) => {
        let n = 0; const end = Date.now() + 1000;
        const step = () => { n++; if (Date.now() < end) requestAnimationFrame(step); else resolve(n); };
        requestAnimationFrame(step);
        setTimeout(() => resolve(n), 1500);
      });
      const nav = performance.getEntriesByType('navigation')[0];
      const html = document.documentElement.outerHTML;
      return {
        vis: document.visibilityState, focus: document.hasFocus(), raf: ticks, title: document.title, text: (document.body?.innerText || '').slice(0, 300),
        // Bukti untuk membedakan SSR/cache service worker dari XHR: apakah dokumen dilayani SW, ukuran transfer, kartu produk, data tertanam.
        sw: Boolean(navigator.serviceWorker?.controller), transfer: nav?.transferSize ?? -1, cards: document.querySelectorAll('[data-testid=\"master-product-card\"], [data-testid=\"divProductWrapper\"], a[data-testid=\"lnkProductContainer\"]').length,
        productLinks: [...document.querySelectorAll('a[href*=\"/ksskomputer/\"]')].filter((a) => /ksskomputer\/[^/?]+(\?|$)/.test(a.href) && !/\/(product|etalase|review|info)/.test(a.href)).length,
        embedded: { getShopProduct: html.includes('GetShopProduct'), productId: (html.match(/product_id/g) || []).length, nextData: Boolean(document.getElementById('__NEXT_DATA__')), htmlKb: Math.round(html.length / 1024) },
      };
    }).catch((error) => ({ vis: 'galat', focus: false, raf: -1, title: '', text: String(error?.message || error).slice(0, 120) }));
    const item = { url, ok, ...probe, gql: gql.slice(0, 20), at: new Date().toISOString() };
    evidence.push(item);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'summary.json'), JSON.stringify({ chrome: context.browser()?.version?.() ?? '', loads: evidence }, null, 1));
    await page.screenshot({ path: path.join(dir, `muat-${loads}.png`), timeout: 5000 }).catch(() => {});
    if (DIAGNOSE) await page.content().then((html) => fs.writeFileSync(path.join(dir, `muat-${loads}.html`), html)).catch(() => {});
    if (DIAGNOSE) console.log(`  bukti: ok=${ok} sw=${probe.sw} transfer=${probe.transfer} kartu=${probe.cards} tautan=${probe.productLinks} tertanam=${JSON.stringify(probe.embedded)}`);
    if (!ok) {
      const ops = [...new Set(gql.map((entry) => entry.op))].join(',');
      console.log(`  kosong: vis=${probe.vis} raf=${probe.raf} ops=[${ops}] galat=${gql.filter((entry) => entry.error).length} judul="${probe.title.slice(0, 60)}"`);
    }
  }
  /** Mengumpulkan semua halaman satu daftar; bila gagal, nextPage menunjukkan halaman untuk dilanjutkan. */
  async function collect(firstUrl, etalaseId, onRow, { startPage = 1, maxRetry = 1 } = {}) {
    let count = 0;
    for (let number = startPage; ; number++) {
      const url = number === 1 ? firstUrl : `${firstUrl}/page/${number}`;
      let result;
      try {
        result = await load(url, { etalaseId, page: number }, maxRetry);
      } catch (error) {
        if (!(error instanceof LoadLimit)) throw error;
        console.log(`  ! ${error.message}`);
        return { count, complete: false, nextPage: number };
      }
      if (!result) {
        console.log(`  ! tidak ada respons produk di halaman ${number}`);
        return { count, complete: false, nextPage: number };
      }
      result.rows.forEach(onRow);
      count += result.rows.length;
      console.log(`  halaman ${number}: ${result.rows.length} produk (muat ke-${loads})`);
      if (!result.hasNext || result.rows.length === 0) return { count, complete: true, nextPage: number + 1 };
    }
  }
  const products = new Map();
  const failures = [];
  const writeSnapshot = (extra) => {
    fs.mkdirSync(OUT, { recursive: true });
    const file = path.join(OUT, 'snapshot.json');
    fs.writeFileSync(file, JSON.stringify({ fetchedAt: new Date().toISOString(), mode: MODE, loads, failures, failedEtalase: [], etalase: [], products: [...products.values()], ...extra }, null, 1));
    return file;
  };
  try {
    console.log('Semua produk');
    const addRow = (row) => {
      if (row.id) products.set(row.id, { ...row, etalaseIds: [] });
    };
    const base = `${STORE}/product`;
    let all = await collect(base, 'etalase', addRow, { maxRetry: 2 });
    if (!all.complete && !DIAGNOSE) {
      // Lanjut dari halaman yang gagal (bukan dari awal) setelah jeda dingin, sekali saja.
      const wait = coolDown();
      console.log(`Semua produk belum lengkap; lanjut dari halaman ${all.nextPage} setelah jeda ${Math.round(wait / 1000)} detik`);
      await sleep(wait);
      all = await collect(base, 'etalase', addRow, { startPage: all.nextPage, maxRetry: 2 });
    }
    if (!all.complete) {
      // Tanpa daftar utama lengkap data tidak boleh diterapkan, jadi etalase tidak perlu dikumpulkan.
      failures.push('semua-produk');
      if (!DIAGNOSE) {
        const file = writeSnapshot({});
        console.log(`\nBERHENTI: 'Semua produk' tidak lengkap setelah satu kali lanjut. Snapshot gagal dicatat: ${file}`);
        process.exitCode = 4;
        return;
      }
    }

    // type 1 = etalase buatan toko; sisanya etalase bawaan Tokopedia.
    let etalase = showcases
      .filter((item) => item.type === 1 && item.count > 0)
      .map((item, position) => ({ id: String(item.id), name: item.name || item.title, alias: item.alias, count: item.count, position }));
    if (LIMIT_ETALASE > 0) etalase = etalase.slice(0, LIMIT_ETALASE);

    let failedShelves = [];
    if (!SKIP_ETALASE) {
      console.log(`Etalase buatan toko: ${etalase.length}`);
      const collectShelf = (shelf) =>
        collect(`${STORE}/etalase/${shelf.alias}`, shelf.id, (row) => {
          const product = products.get(row.id);
          if (product && !product.etalaseIds.includes(shelf.id)) product.etalaseIds.push(shelf.id);
        });
      for (const shelf of etalase) {
        console.log(`Etalase ${shelf.name} (${shelf.count})`);
        const result = await collectShelf(shelf);
        if (!result.complete) failedShelves.push(shelf);
      }
      // Satu putaran ulang untuk etalase gagal, setelah jeda dingin.
      if (failedShelves.length && !DIAGNOSE && loads < MAX_LOADS) {
        const wait = coolDown();
        console.log(`\nPutaran ulang ${failedShelves.length} etalase gagal (jeda ${Math.round(wait / 1000)} detik)`);
        await sleep(wait);
        const again = [];
        for (const shelf of failedShelves) {
          console.log(`Etalase ${shelf.name} (ulang)`);
          const result = await collectShelf(shelf);
          if (!result.complete) again.push(shelf);
        }
        failedShelves = again;
      }
    } else {
      console.log('Mode ringan: etalase dilewati (keanggotaan etalase memakai data lama).');
    }

    if (DIAGNOSE) {
      console.log(`nDiagnosa selesai: ${evidence.length} muat dicatat di ${path.join(EVIDENCE, 'diagnose', RUN_STAMP)}`);
      return;
    }
    const file = writeSnapshot({ failedEtalase: failedShelves.map((shelf) => shelf.id), etalase: SKIP_ETALASE ? [] : etalase });
    console.log(`\nSelesai (${MODE}): ${products.size} produk, ${SKIP_ETALASE ? 0 : etalase.length} etalase, ${loads} muat, gagal: ${failures.length + failedShelves.length}`);
    if (failedShelves.length) console.log(`  etalase gagal: ${failedShelves.map((shelf) => shelf.alias).join(', ')}`);
    console.log(`  ${file}`);
  } finally {
    await context.close().catch(() => {});
  }
}

main().catch((error) => {
  if (error instanceof RateLimited) {
    console.error(`BERHENTI: dugaan pembatasan laju (${error.message}). Snapshot tidak ditulis.`);
    process.exit(3);
  }
  console.error(error instanceof Blocked ? `BERHENTI: ${error.message}. Snapshot tidak ditulis.` : error);
  process.exit(error instanceof Blocked ? 2 : 1);
});
