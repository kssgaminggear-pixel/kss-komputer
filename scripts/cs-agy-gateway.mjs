// Gerbang Antigravity (agy) untuk CS web kssgo.com. Jalankan: node scripts/cs-agy-gateway.mjs
// Endpoint lokal gaya OpenAI di 127.0.0.1:20131. agy gagal/lambat/kuota rendah -> 9router.
// Tanpa paket tambahan. Log tanpa isi chat. Kunci tidak disimpan: header Authorization diteruskan.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { bacaKuota, catatHasil, chunkSse, hariWib, keputusanJalur, komentarSse, rapikan, susunPrompt } from './cs-agy-gateway-lib.mjs';

const REPO_SCRIPTS = path.dirname(fileURLToPath(import.meta.url));
const HOME = path.join(os.homedir(), '.kss-web-agy');
const RUANG = path.join(HOME, 'ruang-agy');
const HOOKS = path.join(RUANG, '.agents', 'hooks.json');
const HOOKS_TEMPLAT = path.join(REPO_SCRIPTS, 'agy', 'hooks.json');
const MODE_FILE = path.join(HOME, 'mode.txt');
const LOG_DIR = path.join(HOME, 'logs');
fs.mkdirSync(path.dirname(HOOKS), { recursive: true });
fs.mkdirSync(LOG_DIR, { recursive: true });

const CFG = {
  port: 20131,
  agyBin: path.join(process.env.LOCALAPPDATA || '', 'agy', 'bin', 'agy.exe'),
  agyModel: 'gemini-4-hydrogen-low',
  agyTimeoutMs: 20000,
  maxParalel: 2,
  batasHarian: 400,
  sisaKuotaMin: 3,
  pemutusGagal: 3,
  pemutusIstirahatMs: 10 * 60 * 1000,
  upstream: 'http://127.0.0.1:20128/v1/chat/completions',
  cadanganModel: '',
  cadanganTimeoutMs: 25000,
  ...(() => {
    try { return JSON.parse(fs.readFileSync(path.join(HOME, 'config.json'), 'utf8')); } catch { return {}; }
  })(),
};

const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const hooksSah = () => {
  try { return sha(fs.readFileSync(HOOKS)) === sha(fs.readFileSync(HOOKS_TEMPLAT)); } catch { return false; }
};
// Salin templat hooks.json ke ruang kerja (di luar repo) saat start.
try { fs.copyFileSync(HOOKS_TEMPLAT, HOOKS); } catch { /* hooksSah() akan menolak agy */ }

const st = {
  mulai: Date.now(), mode: 'agy', hooksSah: false, istirahatSampai: 0, jalan: 0, sisaKuota: null,
  hitunganHari: 0, hari: hariWib(), gagalBeruntun: 0, agyOk: 0, agyGagal: 0, cadanganOk: 0, cadanganGagal: 0,
  terakhirOk: 0, alasanTerakhir: '',
};

function log(baris) {
  const t = new Date(Date.now() + 7 * 3600000).toISOString().replace('T', ' ').slice(0, 19);
  try { fs.appendFileSync(path.join(LOG_DIR, `gerbang-${t.slice(0, 10)}.log`), `${t} WIB ${baris}\n`); } catch { /* abaikan */ }
}
function pakai(ok, detik, galat) {
  const baris = { waktu: new Date().toISOString(), hari: st.hari, jalur: 'agy', model: CFG.agyModel, detik, ok, galat: galat ? String(galat).slice(0, 200) : undefined };
  try { fs.appendFileSync(path.join(HOME, 'pemakaian.jsonl'), JSON.stringify(baris) + '\n'); } catch { /* abaikan */ }
}
const bacaMode = () => {
  try { return fs.readFileSync(MODE_FILE, 'utf8').trim().toLowerCase() === '9router' ? '9router' : 'agy'; } catch { return 'agy'; }
};

// Kuota di latar (jangan di jalur permintaan).
function segarkanKuota() {
  execFile(CFG.agyBin, ['usage'], { timeout: 60000, windowsHide: true }, (err, stdout) => {
    if (!err) st.sisaKuota = bacaKuota(stdout);
  });
}
segarkanKuota();
setInterval(segarkanKuota, 120000).unref();

// Hapus log lama (> 14 hari).
function bersihkanLog() {
  try {
    for (const f of fs.readdirSync(LOG_DIR)) {
      const p = path.join(LOG_DIR, f);
      if (Date.now() - fs.statSync(p).mtimeMs > 14 * 86400000) fs.unlinkSync(p);
    }
  } catch { /* abaikan */ }
}
bersihkanLog();
setInterval(bersihkanLog, 6 * 3600000).unref();

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function hapusPercakapan(id) {
  if (!UUID.test(id)) return;
  // Beri jeda singkat agar agy selesai menutup berkas .db.
  setTimeout(() => {
    execFile(CFG.agyBin, ['conversations', 'clean', '--yes', id], { timeout: 30000, windowsHide: true }, (err) => {
      if (err) log('HAPUS PERCAKAPAN GAGAL ' + id.slice(0, 8));
    });
  }, 1500);
}

function panggilAgy(prompt) {
  return new Promise((resolve) => {
    let selesai = false, buf = '', err = '', pakaiAlat = false, hasil = null, idPercakapan = '';
    const args = ['--input-format', 'stream-json', '--output-format', 'stream-json',
      '--print-timeout', `${Math.ceil(CFG.agyTimeoutMs / 1000)}s`, '--model', CFG.agyModel, '-p='];
    let p;
    try { p = spawn(CFG.agyBin, args, { cwd: RUANG, windowsHide: true }); } catch (e) { return resolve({ ok: false, alasan: 'spawn: ' + e.message }); }
    const akhiri = (r) => { if (selesai) return; selesai = true; clearTimeout(tm); try { p.kill(); } catch { /* sudah selesai */ } resolve(r); };
    // Percakapan agy berisi chat pelanggan: hapus per id begitu proses berhenti.
    p.on('close', () => hapusPercakapan(idPercakapan));
    const tm = setTimeout(() => akhiri({ ok: false, alasan: `timeout ${CFG.agyTimeoutMs}ms` }), CFG.agyTimeoutMs);
    p.on('error', (e) => akhiri({ ok: false, alasan: 'proses: ' + e.message }));
    p.stderr.on('data', (d) => { err = (err + d).slice(-400); });
    p.stdout.on('data', (d) => {
      buf += d;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const baris = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!baris) continue;
        let ev; try { ev = JSON.parse(baris); } catch { continue; }
        const su = ev.step_update;
        if (su && (su.step_type === 'tool' || su.tool_name)) { pakaiAlat = true; akhiri({ ok: false, alasan: 'agy mencoba memakai alat' }); }
        if (ev.conversation_id) idPercakapan = String(ev.conversation_id);
        if (ev.event === 'result') { hasil = ev.result; if (hasil?.conversation_id) idPercakapan = String(hasil.conversation_id); }
      }
    });
    p.on('close', (kode) => {
      if (selesai) return;
      if (pakaiAlat) return akhiri({ ok: false, alasan: 'agy memakai alat' });
      if (!hasil) return akhiri({ ok: false, alasan: `tanpa hasil (exit ${kode})` });
      const teks = String(hasil.response || '').trim();
      if (hasil.status !== 'SUCCESS' || !teks) return akhiri({ ok: false, alasan: `status ${hasil.status}` });
      akhiri({ ok: true, teks, usage: hasil.usage || {} });
    });
    p.stdin.on('error', () => { /* abaikan */ });
    p.stdin.end(JSON.stringify({ event: 'user', message: { role: 'user', content: prompt } }) + '\n');
  });
}

async function cadangan(body, auth, alasan) {
  const isi = { ...body };
  if (CFG.cadanganModel) isi.model = CFG.cadanganModel;
  try {
    const r = await fetch(CFG.upstream, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: auth } : {}) },
      body: JSON.stringify(isi),
      signal: AbortSignal.timeout(CFG.cadanganTimeoutMs),
    });
    if (r.ok) st.cadanganOk++; else st.cadanganGagal++;
    log(`CADANGAN http=${r.status} sebab="${alasan}"`);
    return r;
  } catch (e) {
    st.cadanganGagal++;
    log(`CADANGAN GAGAL ${e.message} sebab="${alasan}"`);
    return null;
  }
}

function json(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}

async function teruskan(res, r, stream) {
  if (!r) return stream ? (res.headersSent || res.writeHead(502, { 'Content-Type': 'application/json' }), res.end('{"error":"gerbang: agy dan cadangan gagal"}')) : json(res, 502, { error: { message: 'gerbang: agy dan cadangan gagal' } });
  if (stream && r.ok && r.body) {
    if (!res.headersSent) res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
    for await (const potongan of r.body) res.write(potongan);
    return res.end();
  }
  if (res.headersSent) return res.end();
  res.writeHead(r.status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(await r.text());
}

async function tangani(req, res, body) {
  const auth = req.headers.authorization || '';
  const stream = body.stream === true;
  const t0 = Date.now();
  if (st.hari !== hariWib()) { st.hari = hariWib(); st.hitunganHari = 0; }
  st.mode = bacaMode();
  st.hooksSah = hooksSah();
  let alasan = Array.isArray(body.messages) && body.messages.length ? keputusanJalur(st, CFG) : 'messages kosong';

  if (!alasan) {
    st.jalan++; st.hitunganHari++;
    let beat;
    if (stream) {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
      res.write(komentarSse());
      beat = setInterval(() => res.write(komentarSse()), 4000);
    }
    let r;
    try { r = await panggilAgy(susunPrompt(body.messages)); } finally { st.jalan--; if (beat) clearInterval(beat); }
    const teks = r.ok ? rapikan(r.teks) : '';
    const detik = Math.round((Date.now() - t0) / 100) / 10;
    if (r.ok && teks) {
      st.agyOk++; st.terakhirOk = Date.now(); catatHasil(st, true, CFG);
      log(`AGY OK ${Date.now() - t0}ms in=${r.usage.input_tokens ?? '?'} out=${r.usage.output_tokens ?? '?'}`);
      pakai(true, detik);
      if (stream) { res.write(chunkSse(teks)); return res.end(); }
      return json(res, 200, {
        id: 'agy-' + t0, object: 'chat.completion', created: Math.floor(t0 / 1000), model: 'kss-cs',
        choices: [{ index: 0, message: { role: 'assistant', content: teks }, finish_reason: 'stop' }],
        usage: { prompt_tokens: r.usage.input_tokens || 0, completion_tokens: r.usage.output_tokens || 0, total_tokens: r.usage.total_tokens || 0 },
      });
    }
    alasan = r.ok ? 'balasan kosong' : r.alasan;
    st.agyGagal++; st.alasanTerakhir = alasan; catatHasil(st, false, CFG);
    pakai(false, detik, alasan);
    log(`AGY GAGAL ${Date.now() - t0}ms ${alasan}`);
  }
  await teruskan(res, await cadangan(body, auth, alasan), stream);
}

const server = http.createServer((req, res) => {
  if (!/^(::1|127\.0\.0\.1|::ffff:127\.0\.0\.1)$/.test(req.socket.remoteAddress || '')) return json(res, 403, { error: 'hanya lokal' });
  if (req.method === 'GET' && (req.url === '/health' || req.url === '/')) {
    st.mode = bacaMode(); st.hooksSah = hooksSah();
    return json(res, 200, {
      ok: true, mode: st.mode, hooksSah: st.hooksSah, istirahat: Date.now() < st.istirahatSampai, penuh: st.jalan >= CFG.maxParalel,
      kuotaRendah: st.sisaKuota != null && st.sisaKuota < CFG.sisaKuotaMin, batasHarianTercapai: st.hitunganHari >= CFG.batasHarian,
      hitungan: { agyOk: st.agyOk, agyGagal: st.agyGagal, cadanganOk: st.cadanganOk, cadanganGagal: st.cadanganGagal },
      terakhirOkSejak: st.terakhirOk ? Math.round((Date.now() - st.terakhirOk) / 1000) : null,
    });
  }
  if (req.method === 'POST' && req.url?.startsWith('/v1/chat/completions')) {
    let data = '';
    req.on('data', (d) => { data += d; if (data.length > 2e6) req.destroy(); });
    req.on('end', () => {
      let body; try { body = JSON.parse(data); } catch { return json(res, 400, { error: { message: 'JSON tidak valid' } }); }
      tangani(req, res, body).catch((e) => { log('ERROR ' + e.message); if (!res.headersSent) json(res, 500, { error: { message: 'gerbang error' } }); else res.end(); });
    });
    return;
  }
  json(res, 404, { error: 'tidak ada' });
});
server.on('error', (e) => { log('SERVER ERROR ' + e.message); console.error(e.message); process.exit(1); });
server.listen(CFG.port, '127.0.0.1', () => { log(`MULAI port=${CFG.port} model=${CFG.agyModel}`); console.log(`gerbang CS web mendengar di 127.0.0.1:${CFG.port}`); });
