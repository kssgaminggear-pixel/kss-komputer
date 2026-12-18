/**
 * Perencana run sinkron: memutuskan skip, ringan (hanya 'Semua produk'), atau penuh (dengan etalase).
 * Fungsi murni; state disimpan run.mjs di %USERPROFILE%\.kss-sync\run-state.json.
 */
export const BUDGET = {
  perDay: 100, // total muat Tokopedia per hari (WIB)
  attempts: 3, // percobaan per hari
  light: { loads: 30, details: 10, timeoutMin: 25 },
  full: { loads: 80, details: 0, timeoutMin: 60 },
  fullEveryDays: 7,
};

const DAY = 864e5;

/** Tanggal WIB (YYYY-MM-DD) dari waktu UTC. */
export const wibDate = (now) => new Date(now.getTime() + 7 * 36e5).toISOString().slice(0, 10);
const wibWeekday = (now) => new Date(now.getTime() + 7 * 36e5).getUTCDay(); // 0 = Minggu

export const freshState = (now, lastFullAt) => ({
  date: wibDate(now), attempts: 0, loads: 0, done: false, stop: null, ...(lastFullAt ? { lastFullAt } : {}),
});

/** Hari baru = hitungan harian direset; lastFullAt dan lastFullTry dibawa. */
export function rollState(state, now) {
  if (state?.date === wibDate(now)) return state;
  return { ...freshState(now, state?.lastFullAt), ...(state?.lastFullTry ? { lastFullTry: state.lastFullTry } : {}) };
}

/**
 * @param state   hasil rollState
 * @param now     Date
 * @param opts    { force, mode: 'auto'|'light'|'full', lastFullAt }  lastFullAt = terbaru dari state dan meta.json
 * @returns { action: 'skip'|'light'|'full', reason }
 */
export function planRun(state, now, { force = false, mode = 'auto', lastFullAt } = {}) {
  if (state.stop) return { action: 'skip', reason: `berhenti untuk hari ini (${state.stop}); Tokopedia dibiarkan reda` };
  if (state.done && !force) return { action: 'skip', reason: 'sinkron hari ini sudah selesai' };
  if (state.attempts >= BUDGET.attempts && !force) return { action: 'skip', reason: `sudah ${state.attempts} percobaan hari ini` };

  const left = BUDGET.perDay - state.loads;
  const need = (kind) => BUDGET[kind].loads + BUDGET[kind].details;
  const fullAge = lastFullAt ? (now.getTime() - Date.parse(lastFullAt)) / DAY : Infinity;
  const wantFull = mode === 'full' || (mode === 'auto' && (wibWeekday(now) === 0 || fullAge >= BUDGET.fullEveryDays));

  if (wantFull && left >= need('full')) return { action: 'full', reason: 'run penuh (etalase)' };
  if (left >= need('light')) {
    return { action: 'light', reason: wantFull ? 'anggaran muat tidak cukup untuk run penuh; memakai ringan' : 'run ringan' };
  }
  return { action: 'skip', reason: `anggaran muat harian habis (${state.loads}/${BUDGET.perDay})` };
}
