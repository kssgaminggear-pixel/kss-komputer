import { describe, expect, it } from 'vitest';
import { compareSpecs, parseStorePackages, specLines } from '../../../scripts/sync/lib/spec-check.mjs';

const SOURCE = `
  { id: 'a', slug: 'paket-a', listingId: '111',
    specs: [
      { category: 'cpu', cpu: 'Core i5-14400 (cache 20MB)' },
    ],
  },
`;

const PACKAGES = [
  {
    listingId: '111',
    slug: 'paket-a',
    specs: {
      cpu: 'Core i5-14400 (cache 20MB, hingga 4,6GHz)',
      ram: '8GB DDR5 4800MHz PC38400',
      ssd: 'SSD NVMe TEAM MP33 512GB PCIe 3.0',
      gpu: 'Intel UHD Graphics 730 (grafis bawaan CPU)',
    },
  },
];

const DESC = `PC rakitan.

Spesifikasi:
- Core i5-14400 (Cache 20MB, up 4,60G)
- CPU DA Fan Air Cooler Intel LGA1700
- Motherboard MSI PRO H610M-E DDR5
- VGA Integrated Intel UHD Graphic 730
- Memory 8GB 4800Mhz DDR5 PC38400
- SSD NVMe TEAM MP33 512GB PCIe 3.0

Bonus:
- Windows 11`;

describe('pemeriksaan spesifikasi paket', () => {
  it('membaca listingId, slug, dan spesifikasi dari store-packages', () => {
    const real = `listingId: '222',\n slug: 'kss-x',\n cpu: 'Core i7-12700F (cache 25MB)',\n ram: '16GB DDR4',\n ssd: 'SSD 512GB',\n gpu: 'RX 7600 8GB',`;
    expect(parseStorePackages(real)[0]).toMatchObject({ listingId: '222', slug: 'kss-x', specs: { ram: '16GB DDR4', gpu: 'RX 7600 8GB' } });
    expect(parseStorePackages(SOURCE)).toHaveLength(1);
  });

  it('hanya mengambil baris di bawah judul Spesifikasi', () => {
    const lines = specLines(DESC);
    expect(lines).toHaveLength(6);
    expect(lines.join('\n')).not.toContain('Windows');
  });

  it('tidak melaporkan apa pun bila spesifikasi cocok', () => {
    const result = compareSpecs(PACKAGES, () => DESC);
    expect(result.mismatches).toEqual([]);
    expect(result.checked).toBe(1);
  });

  it('melaporkan RAM yang berbeda', () => {
    const result = compareSpecs(PACKAGES, () => DESC.replace('Memory 8GB', 'Memory 16GB'));
    expect(result.mismatches).toHaveLength(1);
    expect(result.mismatches[0]).toContain('RAM');
  });

  it('melaporkan prosesor dan SSD yang berbeda, bukan baris motherboard', () => {
    const desc = DESC.replace('i5-14400 (Cache', 'i5-14500 (Cache').replace('512GB', '1TB');
    const result = compareSpecs(PACKAGES, () => desc);
    expect(result.mismatches.map((m: string) => m.split(' ')[1])).toEqual(['Prosesor', 'SSD']);
  });

  it('jenis DDR hanya dibandingkan bila kedua sisi menyebutnya', () => {
    const desc = DESC.replace('Memory 8GB 4800Mhz DDR5 PC38400', 'Memory 8GB 4800Mhz');
    expect(compareSpecs(PACKAGES, () => desc).mismatches).toEqual([]);
    const berbeda = DESC.replace('Memory 8GB 4800Mhz DDR5', 'Memory 8GB 4800Mhz DDR4');
    expect(compareSpecs(PACKAGES, () => berbeda).mismatches).toHaveLength(1);
  });

  it('deskripsi kosong atau tanpa bagian Spesifikasi dicatat belum terbaca, bukan beda', () => {
    expect(compareSpecs(PACKAGES, () => undefined)).toMatchObject({ mismatches: [], checked: 0 });
    expect(compareSpecs(PACKAGES, () => undefined).unreadable[0]).toContain('belum diambil');
    expect(compareSpecs(PACKAGES, () => 'Tanpa judul spesifikasi').unreadable[0]).toContain('tidak memuat bagian Spesifikasi');
  });
});
