import { describe, expect, it } from 'vitest';
import { csStatus, syncStatus } from '@/lib/admin-overview';

const HOUR = 36e5;
const NOW = Date.parse('2026-12-02T10:00:00Z');
const ago = (hours: number) => new Date(NOW - hours * HOUR).toISOString();

describe('syncStatus', () => {
  it('segar sampai 36 jam', () => {
    expect(syncStatus(ago(5), NOW)).toMatchObject({ tone: 'ok', hours: 5 });
    expect(syncStatus(ago(36), NOW).tone).toBe('ok');
  });

  it('perlu dicek antara 36 dan 72 jam, terlambat sesudahnya', () => {
    expect(syncStatus(ago(37), NOW).tone).toBe('warn');
    expect(syncStatus(ago(72), NOW).tone).toBe('warn');
    expect(syncStatus(ago(73), NOW).tone).toBe('danger');
  });

  it('waktu tidak terbaca dianggap bermasalah dan waktu di masa depan tidak negatif', () => {
    expect(syncStatus('bukan-tanggal', NOW)).toMatchObject({ tone: 'danger', label: 'Tidak diketahui' });
    expect(syncStatus(ago(-3), NOW).hours).toBe(0);
  });
});

describe('csStatus', () => {
  it('membedakan tiga keadaan gagal dari berfungsi', () => {
    expect(csStatus({ configured: false, reachable: false, answering: false }).label).toBe('Belum dikonfigurasi');
    expect(csStatus({ configured: true, reachable: false, answering: false }).label).toBe('Tidak terjangkau');
    expect(csStatus({ configured: true, reachable: true, answering: false }).label).toBe('Tidak menjawab');
    expect(csStatus({ configured: true, reachable: true, answering: true })).toMatchObject({ tone: 'ok', label: 'Berfungsi' });
  });
});
