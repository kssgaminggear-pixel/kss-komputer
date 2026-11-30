import { describe, expect, it } from 'vitest';
import { isQuoteListing, toDisplayName, toDisplayShelf } from '../marketplace/display';
import { getTopSellers } from '../marketplace/server';

describe('perapian nama tampilan', () => {
  it('membuang awalan [Baru] dan [New] saja', () => {
    expect(toDisplayName('[Baru] Mouse Wireless Logitech M185')).toBe('Mouse Wireless Logitech M185');
    expect(toDisplayName('[New] [Baru] Kabel HDMI')).toBe('Kabel HDMI');
    expect(toDisplayName('[Upgrade] RAM 16GB')).toBe('[Upgrade] RAM 16GB');
  });

  it('menenangkan nama serba kapital tanpa mengubah kode model dan singkatan', () => {
    expect(toDisplayName('MSI GAMING MONITOR 27 INCH MAG 275UPD E14 IPS 4K UHD HDMI 144HZ')).toBe(
      'MSI Gaming Monitor 27 Inch MAG 275UPD E14 IPS 4K UHD HDMI 144HZ'
    );
    expect(toDisplayName('SSD NVME TEAM MP44L 1TB WIFI')).toBe('SSD NVMe Team MP44L 1TB WiFi');
    expect(toDisplayShelf('PERLENGKAPAN KASIR')).toBe('Perlengkapan Kasir');
    expect(toDisplayShelf('PC - KANTOR')).toBe('PC - Kantor');
    expect(toDisplayShelf('PC - Game DAN Desain Expert')).toBe('PC - Game dan Desain Expert');
  });

  it('membiarkan nama yang sudah campuran', () => {
    const name = 'Monitor Asus ProArt Display PA32QCV 32 inch IPS 60Hz';
    expect(toDisplayName(name)).toBe(name);
  });

  it('listing penawaran tidak masuk produk terlaris', () => {
    expect(isQuoteListing('KOMPUTER / PC RAKITAN CUSTOM SPEC #2 (Penawaran Khusus)')).toBe(true);
    expect(isQuoteListing('Monitor Gaming Spec 165Hz')).toBe(false);
    const top = getTopSellers(18);
    expect(top).toHaveLength(18);
    expect(top.some((item) => isQuoteListing(item.name))).toBe(false);
  });
});
