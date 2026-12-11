import { describe, expect, it, vi } from 'vitest';
import * as modul from '../../../scripts/sync/lib/ai-penyedia.mjs';

/* eslint-disable @typescript-eslint/no-explicit-any */
const createPolisher = modul.createPolisher as (env: Record<string, string>, deps?: Record<string, unknown>) => any;
const { bacaAliranAgy, ringkasAi } = modul as any;

const SUMBER = 'Prosesor Intel Core i5 12400F untuk gaming dan kerja. Cache 18MB dengan 6 core dan 12 thread.';
const BERSIH = 'Prosesor Intel Core i5 12400F untuk gaming dan kerja.\n- Cache 18MB\n- 6 core dan 12 thread';

const dasar = (extra: Record<string, unknown> = {}) => ({
  hooksSah: () => true,
  bacaKuotaAgy: async () => 80,
  cadangan: null,
  ...extra,
});

describe('penyedia AI sinkron', () => {
  it('agy berhasil dan lolos penjaga', async () => {
    const polish = createPolisher({}, dasar({ jalankanAgy: async () => ({ ok: true, teks: BERSIH }) }));
    expect(await polish(SUMBER)).toBe(BERSIH);
    expect(polish.state.agy.ok).toBe(1);
  });

  it('keluaran dengan angka baru ditolak penjaga, bukan kegagalan jalur', async () => {
    const polish = createPolisher({}, dasar({ jalankanAgy: async () => ({ ok: true, teks: BERSIH + '\n- Garansi 99 bulan' }) }));
    expect(await polish(SUMBER)).toBeNull();
    expect(polish.state.agy.gagal).toBe(0);
  });

  it('agy gagal -> cadangan 9router', async () => {
    const cadangan = Object.assign(vi.fn(async () => BERSIH), { state: { down: '' } });
    const polish = createPolisher({}, dasar({ jalankanAgy: async () => ({ ok: false, alasan: 'agy memakai alat' }), cadangan }));
    expect(await polish(SUMBER)).toBe(BERSIH);
    expect(polish.state.cadangan.ok).toBe(1);
    expect(polish.state.alasan).toBe('agy memakai alat');
  });

  it('2 gagal beruntun -> agy dihentikan untuk sisa run', async () => {
    const jalankanAgy = vi.fn(async () => ({ ok: false, alasan: 'timeout' }));
    const polish = createPolisher({}, dasar({ jalankanAgy }));
    await polish(SUMBER);
    await polish(SUMBER);
    await polish(SUMBER);
    expect(jalankanAgy).toHaveBeenCalledTimes(2);
  });

  it('kuota rendah atau hooks tidak sah -> agy dilewati', async () => {
    const agy = vi.fn(async () => ({ ok: true, teks: BERSIH }));
    const rendah = createPolisher({}, dasar({ jalankanAgy: agy, bacaKuotaAgy: async () => 2 }));
    expect(await rendah(SUMBER)).toBeNull();
    const tidakSah = createPolisher({}, dasar({ jalankanAgy: agy, hooksSah: () => false }));
    expect(await tidakSah(SUMBER)).toBeNull();
    expect(agy).not.toHaveBeenCalled();
    expect(tidakSah.state.down).toMatch(/hooks/);
  });

  it('keduanya gagal -> null dan keadaan berhenti', async () => {
    const polish = createPolisher({}, dasar({ jalankanAgy: async () => ({ ok: false, alasan: 'x' }) }));
    expect(await polish(SUMBER)).toBeNull();
    expect(polish.state.down).not.toBe('');
  });

  it('batas 20 panggilan agy per run', async () => {
    const jalankanAgy = vi.fn(async () => ({ ok: true, teks: BERSIH }));
    const polish = createPolisher({}, dasar({ jalankanAgy }));
    for (let i = 0; i < 25; i++) await polish(SUMBER);
    expect(jalankanAgy).toHaveBeenCalledTimes(20);
  });

  it('SYNC_AI=mati -> tanpa perapi', () => {
    expect(createPolisher({ SYNC_AI: 'mati' }, dasar())).toBeNull();
    expect(ringkasAi(null)).toBe('tidak dipakai');
  });

  it('bacaAliranAgy: baris rusak diabaikan, alat dan id terbaca', () => {
    const acc = { id: '', pakaiAlat: false, hasil: null as unknown };
    bacaAliranAgy('bukan json', acc);
    bacaAliranAgy('{"event":"init","conversation_id":"7d16e997-964f-4b18-852e-0ea4dc633b71"}', acc);
    bacaAliranAgy('{"step_update":{"step_type":"tool","tool_name":"x"}}', acc);
    bacaAliranAgy('{"event":"result","result":{"status":"SUCCESS","response":"ok"}}', acc);
    expect(acc.id).toBe('7d16e997-964f-4b18-852e-0ea4dc633b71');
    expect(acc.pakaiAlat).toBe(true);
    expect(acc.hasil).toMatchObject({ response: 'ok' });
  });
});
