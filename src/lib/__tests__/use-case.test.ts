import { describe, expect, it } from 'vitest';
import { analyzeUseCases, inferUseCases, parseBudget, parseGpu, parseRamGb, specsToText } from '../catalog/use-case';
import { STORE_PACKAGES } from '../store-packages';

const kinds = (name: string, specText = '') => inferUseCases({ name, specText });

describe('parseGpu', () => {
  it('membaca model NVIDIA, AMD, dan VGA generik', () => {
    expect(parseGpu('RTX 5070 TI 16GB')).toMatchObject({ vendor: 'nvidia', tier: 4, vramGb: 16, rtx: true });
    expect(parseGpu('GTX 1660 Super 6GB')).toMatchObject({ vendor: 'nvidia', tier: 2 });
    expect(parseGpu('Radeon RX 580 8GB')).toMatchObject({ vendor: 'amd', tier: 2, vramGb: 8 });
    expect(parseGpu('RX 9070 XT')).toMatchObject({ vendor: 'amd', tier: 4 });
    expect(parseGpu('Core i5 + VGA 4GB')).toMatchObject({ vendor: null, tier: 1, vramGb: 4 });
    expect(parseGpu('Core i3 SSD siap pakai').tier).toBe(0);
    expect(parseGpu('Quadro A400').workstation).toBe(true);
  });
});

describe('parseRamGb', () => {
  it('mengambil RAM sistem, bukan VRAM', () => {
    expect(parseRamGb('RTX 5070 12GB RAM 32GB')).toBe(32);
    expect(parseRamGb('i9, 5070 12GB, 32GB DDR5')).toBe(32);
    expect(parseRamGb('VGA 8GB')).toBeNull();
  });
});

describe('inferUseCases: paket KSS', () => {
  const byId = (id: string) => {
    const pkg = STORE_PACKAGES.find((p) => p.slug === id)!;
    return inferUseCases({ name: pkg.name, specText: specsToText(pkg.specs) });
  };
  it('memetakan enam paket sesuai rancangan', () => {
    expect(byId('kss-paket-bronze')).toEqual(['gaming']);
    expect(byId('kss-paket-silver')).toContain('gaming');
    expect(byId('kss-pc-i7-12700f-rx-7600')).toEqual(['gaming', 'desain']);
    expect(byId('kss-pc-i9-14900k-rtx-5070')).toEqual(['gaming', 'desain', 'ai']);
  });
  it('RTX 5060 Ti 8GB dengan RAM 32GB masuk AI sebagai pemula', () => {
    const pkg = STORE_PACKAGES.find((p) => p.slug === 'kss-pc-i7-14700kf-rtx-5060-ti')!;
    const result = analyzeUseCases({ name: pkg.name, specText: specsToText(pkg.specs) });
    expect(result.useCases).toContain('ai');
    expect(result.aiStarter).toBe(true);
  });
});

describe('inferUseCases: judul listing Toko', () => {
  it('PC tanpa VGA = office', () => {
    expect(kinds('[Baru] Komputer/PC Rakitan Core i3 Bergaransi Siap Pakai')).toEqual(['office']);
    expect(kinds('PC AIO Core i5-7400 SSD 512GB RAM 16GB 22 / 24 Inch All In One')).toEqual(['office']);
    expect(kinds('Komputer SLIM / Thin / MINI PC [Core i5, SSD 512GB] Siap Pakai')).toEqual(['office']);
  });
  it('PC game dan desain', () => {
    expect(kinds('[Baru]Komputer/PC Ryzen 7 5700X + VGA GTX 1650 + SSD NVME')).toContain('gaming');
    expect(kinds('PC Rakitan/Komputer [Core i5, VGA 4GB, RAM 16GB] Cocok Desain dan Game')).toEqual(['gaming', 'desain']);
  });
  it('PC AI hanya untuk NVIDIA RTX tinggi dengan RAM besar', () => {
    expect(kinds('Komputer/PC AI Core I9 14900K, 5070 12GB, 32GB DDR5, NVME 2TB Beast Gaming Desain')).toContain('gaming');
    expect(kinds('PC Desktop AI Ryzen 7 7800X3D + RTX 5070 TI 16GB + RAM 32GB')).toContain('ai');
    expect(kinds('PC Ryzen 5 5600X, RAM 16GB, RTX 3050 Gaming')).not.toContain('ai');
    expect(kinds('PC Ryzen 7 RX 7600 32GB RAM')).not.toContain('ai');
  });
  it('server dan mining dikecualikan', () => {
    expect(kinds('Server Xeon E5 rackmount')).toEqual([]);
    expect(kinds('PC Mining Rig 6 GPU')).toEqual([]);
  });
});

describe('parseBudget', () => {
  it('menerima berbagai format rupiah', () => {
    expect(parseBudget('8jt')).toBe(8_000_000);
    expect(parseBudget('8,5 juta')).toBe(8_500_000);
    expect(parseBudget('8.000.000')).toBe(8_000_000);
    expect(parseBudget('Rp 12000000')).toBe(12_000_000);
  });
  it('menolak nol, negatif, kosong, teks, dan di luar rentang', () => {
    for (const bad of ['', '0', '-5000000', 'abc', '1000000', '999jt', null, undefined]) {
      expect(parseBudget(bad as string | null | undefined)).toBeNull();
    }
  });
});
