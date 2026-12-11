/**
 * Perapi deskripsi sinkron Toko: Antigravity (agy) dulu, 9router sebagai cadangan, lalu null
 * (null = pakai deskripsi mentah yang sudah dibersihkan aturan; tidak pernah menebak).
 * Antarmuka sama dengan createPolisher lama: polish(teks) -> string|null, polish.state.
 * Agy dijalankan di folder luar repo dengan hooks yang menolak semua alat; percakapan dihapus per id.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { bacaKuota, rapikan } from '../../cs-agy-gateway-lib.mjs';
import { createPolisher as createNineRouterPolisher, isFaithful, PROMPT } from './describe.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HERE = path.dirname(fileURLToPath(import.meta.url));
const HOOKS_TEMPLAT = path.join(HERE, '..', '..', 'agy', 'hooks.json');

export const BATAS_AGY_PER_RUN = 20;
export const SISA_KUOTA_MIN = 3;
export const GAGAL_BERUNTUN_MAKS = 2;

/** Satu baris stream-json agy -> perubahan pada penampung hasil (fungsi murni, rusak diabaikan). */
export function bacaAliranAgy(baris, acc) {
  let ev;
  try { ev = JSON.parse(baris); } catch { return acc; }
  if (ev.conversation_id) acc.id = String(ev.conversation_id);
  const su = ev.step_update;
  if (su && (su.step_type === 'tool' || su.tool_name)) acc.pakaiAlat = true;
  if (ev.event === 'result' && ev.result) {
    acc.hasil = ev.result;
    if (ev.result.conversation_id) acc.id = String(ev.result.conversation_id);
  }
  return acc;
}

const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');

function agyBin(env) {
  return env.AGY_BIN || path.join(env.LOCALAPPDATA || '', 'agy', 'bin', 'agy.exe');
}

function siapkanRuang(env) {
  const ruang = path.join(env.KSS_SYNC_HOME || path.join(os.homedir(), '.kss-sync'), 'ruang-agy');
  const hooks = path.join(ruang, '.agents', 'hooks.json');
  fs.mkdirSync(path.dirname(hooks), { recursive: true });
  fs.copyFileSync(HOOKS_TEMPLAT, hooks);
  const sah = sha(fs.readFileSync(hooks)) === sha(fs.readFileSync(HOOKS_TEMPLAT));
  return { ruang, sah };
}

function hapusPercakapan(bin, id) {
  if (!UUID.test(id || '')) return;
  setTimeout(() => execFile(bin, ['conversations', 'clean', '--yes', id], { timeout: 30000, windowsHide: true }, () => {}), 1500);
}

/** Jalankan agy sekali. Hasil: { ok, teks } atau { ok:false, alasan }. */
export function jalankanAgyAsli(prompt, { bin, ruang, model, timeoutMs }) {
  return new Promise((resolve) => {
    const acc = { id: '', pakaiAlat: false, hasil: null };
    let buf = '', selesai = false, p;
    const akhiri = (r) => { if (selesai) return; selesai = true; clearTimeout(tm); try { p.kill(); } catch { /* selesai */ } resolve(r); };
    const tm = setTimeout(() => akhiri({ ok: false, alasan: 'timeout' }), timeoutMs);
    try {
      p = spawn(bin, ['--input-format', 'stream-json', '--output-format', 'stream-json', '--print-timeout', `${Math.ceil(timeoutMs / 1000)}s`, '--model', model, '-p='], { cwd: ruang, windowsHide: true });
    } catch (e) { return akhiri({ ok: false, alasan: 'spawn: ' + e.message }); }
    p.on('error', (e) => akhiri({ ok: false, alasan: 'proses: ' + e.message }));
    p.on('close', (kode) => {
      hapusPercakapan(bin, acc.id);
      if (selesai) return;
      if (acc.pakaiAlat) return akhiri({ ok: false, alasan: 'agy memakai alat' });
      if (!acc.hasil) return akhiri({ ok: false, alasan: `tanpa hasil (exit ${kode})` });
      const teks = String(acc.hasil.response || '').trim();
      if (acc.hasil.status !== 'SUCCESS' || !teks) return akhiri({ ok: false, alasan: `status ${acc.hasil.status}` });
      akhiri({ ok: true, teks });
    });
    p.stdout.on('data', (d) => {
      buf += d;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const baris = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (baris) bacaAliranAgy(baris, acc);
        if (acc.pakaiAlat) akhiri({ ok: false, alasan: 'agy mencoba memakai alat' });
      }
    });
    p.stdin.on('error', () => {});
    p.stdin.end(JSON.stringify({ event: 'user', message: { role: 'user', content: prompt } }) + '\n');
  });
}

function kuotaAgy(bin) {
  return new Promise((resolve) => {
    execFile(bin, ['usage'], { timeout: 60000, windowsHide: true }, (err, out) => resolve(err ? null : bacaKuota(out)));
  });
}

/**
 * deps (untuk tes): { jalankanAgy, bacaKuotaAgy, hooksSah, cadangan }.
 * SYNC_AI=agy|9router|mati memaksa jalur; bawaan agy lalu 9router.
 */
export function createPolisher(env = process.env, deps = {}) {
  const mode = (env.SYNC_AI || 'agy').toLowerCase();
  if (mode === 'mati') return null;
  const bin = agyBin(env);
  const model = env.SYNC_AGY_MODEL || 'gemini-4-hydrogen-medium';
  const timeoutMs = Number(env.SYNC_AGY_TIMEOUT_MS) || 90_000;
  const cadangan = deps.cadangan !== undefined ? deps.cadangan : createNineRouterPolisher(env);

  const state = {
    down: '', jalur: mode === '9router' ? '9router' : 'agy', alasan: '',
    agy: { ok: 0, gagal: 0, beruntun: 0 }, cadangan: { ok: 0, gagal: 0 },
  };
  let agyBoleh = mode !== '9router';
  let siap = false;
  let ruang = '';

  async function siapkan() {
    siap = true;
    if (!agyBoleh) return;
    try {
      const r = deps.hooksSah ? { ruang: 'uji', sah: deps.hooksSah() } : siapkanRuang(env);
      ruang = r.ruang;
      if (!r.sah) { agyBoleh = false; state.alasan = 'hooks agy tidak sah'; return; }
      const sisa = await (deps.bacaKuotaAgy ? deps.bacaKuotaAgy() : kuotaAgy(bin));
      if (sisa != null && sisa < SISA_KUOTA_MIN) { agyBoleh = false; state.alasan = `kuota agy ${sisa}%`; }
    } catch (e) { agyBoleh = false; state.alasan = 'siapkan agy: ' + e.message; }
  }

  const polish = async (source) => {
    if (!siap) await siapkan();
    const potong = source.slice(0, 3000);
    if (agyBoleh && state.agy.ok + state.agy.gagal < BATAS_AGY_PER_RUN) {
      const prompt = `${PROMPT}\nJangan memakai alat apa pun.\n\n=== TEKS SUMBER ===\n${potong}`;
      const r = await (deps.jalankanAgy ? deps.jalankanAgy(prompt) : jalankanAgyAsli(prompt, { bin, ruang, model, timeoutMs }));
      if (r.ok) {
        state.agy.ok++; state.agy.beruntun = 0;
        const teks = rapikan(r.teks);
        return isFaithful(teks, potong) ? teks : null; // ditolak penjaga: bukan kegagalan jalur
      }
      state.agy.gagal++; state.agy.beruntun++; state.alasan = r.alasan;
      if (state.agy.beruntun >= GAGAL_BERUNTUN_MAKS) agyBoleh = false;
    }
    if (cadangan && !cadangan.state.down) {
      state.jalur = '9router';
      const out = await cadangan(source);
      if (out) state.cadangan.ok++; else state.cadangan.gagal++;
      return out;
    }
    state.down = state.alasan || 'agy dan 9router tidak tersedia';
    return null;
  };
  polish.state = state;
  return polish;
}

export function ringkasAi(polish) {
  if (!polish) return 'tidak dipakai';
  const s = polish.state;
  const dipakai = s.agy.ok + s.cadangan.ok;
  const alasan = s.alasan ? `, alasan: ${s.alasan}` : '';
  return `agy ${s.agy.ok}/${s.agy.ok + s.agy.gagal} berhasil, 9router ${s.cadangan.ok}/${s.cadangan.ok + s.cadangan.gagal} berhasil${alasan}${s.down ? ` (berhenti: ${s.down})` : ''}; ${dipakai} deskripsi dirapikan`;
}
