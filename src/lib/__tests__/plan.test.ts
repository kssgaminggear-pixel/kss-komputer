import { describe, expect, it } from 'vitest';
import { BUDGET, freshState, planRun, rollState, wibDate } from '../../../scripts/sync/lib/plan.mjs';

type State = { date: string; attempts: number; loads: number; done: boolean; stop: string | null; lastFullAt?: string };
const plan = planRun as unknown as (s: State, now: Date, o?: { force?: boolean; mode?: string; lastFullAt?: string }) => { action: string; reason: string };
const fresh = freshState as unknown as (now: Date, lastFullAt?: string) => State;
const roll = rollState as unknown as (s: State, now: Date) => State;

const selasa = new Date('2026-12-15T03:17:00Z'); // 10:17 WIB, Selasa
const minggu = new Date('2026-12-20T03:17:00Z'); // Minggu WIB
const recent = '2026-12-14T00:00:00Z'; // 1 hari sebelum selasa

describe('perencana run sinkron', () => {
  it('hari biasa: ringan bila run penuh baru saja', () => {
    expect(plan(fresh(selasa), selasa, { lastFullAt: recent }).action).toBe('light');
  });

  it('Minggu atau run penuh >= 7 hari: penuh', () => {
    expect(plan(fresh(minggu), minggu, { lastFullAt: '2026-12-19T00:00:00Z' }).action).toBe('full');
    expect(plan(fresh(selasa), selasa, { lastFullAt: '2026-12-08T00:00:00Z' }).action).toBe('full');
    expect(plan(fresh(selasa), selasa, {}).action).toBe('full'); // belum pernah penuh
  });

  it('selesai, berhenti, atau 3 percobaan: dilewati', () => {
    expect(plan({ ...fresh(selasa), done: true }, selasa, { lastFullAt: recent }).action).toBe('skip');
    expect(plan({ ...fresh(selasa), stop: 'ratelimit' }, selasa, { lastFullAt: recent }).action).toBe('skip');
    expect(plan({ ...fresh(selasa), attempts: 3 }, selasa, { lastFullAt: recent }).action).toBe('skip');
  });

  it('--force melewati selesai dan percobaan, tetapi tidak berhenti dan anggaran', () => {
    expect(plan({ ...fresh(selasa), done: true, attempts: 3 }, selasa, { force: true, lastFullAt: recent }).action).toBe('light');
    expect(plan({ ...fresh(selasa), stop: 'blocked' }, selasa, { force: true, lastFullAt: recent }).action).toBe('skip');
    expect(plan({ ...fresh(selasa), loads: 95 }, selasa, { force: true, lastFullAt: recent }).action).toBe('skip');
  });

  it('anggaran muat: penuh turun jadi ringan bila sisa kurang dari 80', () => {
    const state = { ...fresh(selasa), loads: 30 };
    expect(plan(state, selasa, { lastFullAt: '2026-12-01T00:00:00Z' }).action).toBe('light');
    expect(BUDGET.perDay - BUDGET.light.loads - BUDGET.light.details).toBeGreaterThanOrEqual(0);
  });

  it('mode eksplisit menimpa auto', () => {
    expect(plan(fresh(minggu), minggu, { mode: 'light', lastFullAt: recent }).action).toBe('light');
    expect(plan(fresh(selasa), selasa, { mode: 'full', lastFullAt: recent }).action).toBe('full');
  });

  it('hari WIB berganti: hitungan direset, lastFullAt dibawa', () => {
    const old = { ...fresh(selasa, recent), attempts: 3, loads: 90, done: true, stop: 'ratelimit' };
    const next = roll(old, new Date('2026-12-16T03:17:00Z'));
    expect(next).toMatchObject({ attempts: 0, loads: 0, done: false, stop: null, lastFullAt: recent });
    expect(wibDate(new Date('2026-12-15T18:00:00Z'))).toBe('2026-12-16'); // 01:00 WIB
  });
});
