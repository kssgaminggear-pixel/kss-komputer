import type { ProductCategory } from './types';

/**
 * Paket PC yang dijual KSS Komputer di Tokopedia ("Khusus Tokopedia").
 * Spesifikasi disalin dari deskripsi listing (diambil 2026-12-01); jangan menambah
 * isi yang tidak ada di listing. Harga total tidak ditulis di sini: dibaca dari
 * data sinkron lewat `listingId`, sehingga mengikuti Tokopedia.
 * Sinkron harian tidak mengambil deskripsi, jadi perubahan spek perlu disalin manual.
 */
export type PackageSpecCategory = ProductCategory | 'input' | 'wireless';

export interface PackageSpec {
  category: PackageSpecCategory;
  label: string;
  name: string;
}

export interface StorePackage {
  id: string;
  listingId: string;
  slug: string;
  name: string;
  platform: 'Intel Core';
  description: string;
  /** Dua label pendek untuk kartu. */
  highlights: string[];
  specs: PackageSpec[];
  featured?: boolean;
}

const LABELS: Record<string, string> = {
  cpu: 'Prosesor',
  cooler: 'Pendingin',
  motherboard: 'Motherboard',
  gpu: 'Kartu grafis',
  ram: 'Memori RAM',
  ssd: 'Penyimpanan',
  case: 'Casing',
  psu: 'Catu daya',
  input: 'Keyboard dan mouse',
  wireless: 'Wi-Fi dan Bluetooth',
};

const ORDER = ['cpu', 'cooler', 'motherboard', 'gpu', 'ram', 'ssd', 'case', 'psu', 'input', 'wireless'] as const;

function specs(names: Record<(typeof ORDER)[number], string>): PackageSpec[] {
  return ORDER.map((category) => ({ category, label: LABELS[category], name: names[category] }));
}

export const STORE_PACKAGES: StorePackage[] = [
  {
    id: 'paket-bronze',
    listingId: '100000339470',
    slug: 'kss-paket-bronze',
    name: 'Paket Bronze',
    platform: 'Intel Core',
    description: 'PC rakitan dengan Core i5-4590, Radeon RX 580 8GB, RAM 16GB, dan SSD NVMe 256GB.',
    highlights: ['Core i5-4590', 'RX 580 8GB'],
    featured: true,
    specs: specs({
      cpu: 'Core i5-4590 (cache 6MB, hingga 3,7GHz)',
      cooler: 'Paradox Cooler CL290 RGB',
      motherboard: 'Chipset Intel H81 NVMe',
      gpu: 'ATI Radeon RX 580 8GB DDR5 256-bit',
      ram: '16GB (8x2) PC12800 1600MHz',
      ssd: 'SSD NVMe 256GB M.2 SATA PCIe 3.0',
      case: 'Bazzera CL10 + 3 fan LED RGB',
      psu: 'Ruix Titan 600W 80+ Efficiency',
      input: 'Acer OCC307 berkabel',
      wireless: 'Adapter wireless dan Bluetooth 4.0',
    }),
  },
  {
    id: 'paket-silver',
    listingId: '100839576352',
    slug: 'kss-paket-silver',
    name: 'Paket Silver (Mini PC)',
    platform: 'Intel Core',
    description: 'Mini PC rakitan dengan Core i3-10105F, Radeon RX 580 8GB, RAM 16GB, dan SSD NVMe 256GB.',
    highlights: ['Core i3-10105F', 'RX 580 8GB'],
    specs: specs({
      cpu: 'Core i3-10105F (cache 6MB, hingga 4,3GHz)',
      cooler: 'Paradox Cooler CL290 RGB',
      motherboard: 'Colorful CH510M-K M.2',
      gpu: 'ATI Radeon RX 580 8GB DDR5 256-bit',
      ram: '16GB DDR4 3200MHz PC25600',
      ssd: 'SSD NVMe 256GB M.2 SATA PCIe 3.0',
      case: 'Hose Pandora White mATX dengan pegangan',
      psu: 'Ruix Titan 600W 80+ Efficiency',
      input: 'Acer OCC307 berkabel',
      wireless: 'Dongle wireless dan Bluetooth 4.0',
    }),
  },
  {
    id: 'paket-gold',
    listingId: '102553562141',
    slug: 'kss-paket-gold',
    name: 'Paket Gold',
    platform: 'Intel Core',
    description: 'PC rakitan dengan Core Ultra 7 265K, GeForce RTX 3050 6GB, RAM 16GB DDR5, dan SSD NVMe 512GB.',
    highlights: ['Core Ultra 7 265K', 'RTX 3050 6GB'],
    specs: specs({
      cpu: 'Core Ultra 7 265K (cache 30MB, hingga 5,5GHz)',
      cooler: 'Ruix X6000 tower 6 heatpipe',
      motherboard: 'MSI PRO chipset H810M NVMe',
      gpu: 'NVIDIA GeForce RTX 3050 6GB GDDR6 dual fan',
      ram: '16GB DDR5 4800MHz PC38400',
      ssd: 'SSD NVMe Team T-Force G50 512GB PCIe 4.0',
      case: 'Paradox Ravenger + fan 17 inci ARGB',
      psu: 'Bezzera Ultimax 550W 80 Plus Bronze',
      input: 'Acer OCC307 berkabel',
      wireless: 'Adapter wireless dan Bluetooth 4.0',
    }),
  },
  {
    id: 'paket-platinum',
    listingId: '100839587531',
    slug: 'kss-paket-platinum',
    name: 'Paket Platinum',
    platform: 'Intel Core',
    description: 'PC rakitan dengan Core i9-14900K, Gigabyte RX 9060 XT 16GB, RAM 32GB DDR4, dan SSD NVMe 1TB.',
    highlights: ['Core i9-14900K', 'RX 9060 XT 16GB'],
    specs: specs({
      cpu: 'Core i9-14900K (cache 36MB, hingga 6,0GHz)',
      cooler: 'Thermalright Assassin X120R Digital ARGB',
      motherboard: 'ASUS PRIME B760M-A WIFI D4',
      gpu: 'Gigabyte RX 9060 XT OC 16GB GDDR6 triple fan',
      ram: 'Kingston Hyper DDR4 32GB (16x2) 3200MHz',
      ssd: 'SSD NVMe ADATA Legend 860 1TB PCIe 4.0',
      case: 'Cougar Gemini M',
      psu: 'Segotep BN750 750W 80+ Bronze PCIe 5.1',
      input: 'Rapoo mechanical V500 dan mouse V16 RGB',
      wireless: 'M.2 Wi-Fi 6E dan Bluetooth 5.3',
    }),
  },
];
