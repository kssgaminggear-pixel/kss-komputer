import { SPEC_CATEGORIES, SPEC_LABELS } from './catalog/spec-fields';
import type { ProductCategory } from './types';

/**
 * PC siap pakai yang dijual KSS Komputer di Tokopedia dan punya foto di data sinkron.
 * Spesifikasi disalin dari deskripsi listing (diambil 2026-12-01); jangan menambah
 * isi yang tidak ada di listing. Bila judul listing berbeda dengan bagian
 * "Spesifikasi", yang dipakai bagian "Spesifikasi". Harga total tidak ditulis di sini: dibaca dari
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

const LABELS: Record<string, string> = SPEC_LABELS;

const ORDER = SPEC_CATEGORIES;

type SpecNames = Record<Exclude<(typeof ORDER)[number], 'wireless'>, string> & { wireless?: string };

/** Baris yang tidak tertulis di listing tidak ditampilkan. */
function specs(names: SpecNames): PackageSpec[] {
  return ORDER.flatMap((category) => {
    const name = names[category];
    return name ? [{ category, label: LABELS[category], name }] : [];
  });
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
    id: 'pc-i5-12400f',
    listingId: '14946880701',
    slug: 'kss-pc-i5-12400f-gtx-1660-super',
    name: 'PC Core i5-12400F + GTX 1660 Super',
    platform: 'Intel Core',
    description: 'PC rakitan dengan Core i5-12400F, GeForce GTX 1660 Super 6GB, RAM 16GB DDR4, dan SSD NVMe 512GB.',
    highlights: ['Core i5-12400F', 'GTX 1660 Super 6GB'],
    specs: specs({
      cpu: 'Core i5-12400F (cache 18MB, hingga 4,4GHz)',
      cooler: 'Raptor X2000 RGB',
      motherboard: 'Colorful H610M-E WIFI',
      gpu: 'NVIDIA GTX 1660 Super 6GB 192-bit',
      ram: '16GB DDR4 PC21300 2666MHz',
      ssd: 'SSD NVMe 512GB M.2 SATA PCIe 3.0',
      case: 'Infinity Vesta V6 + 5 fan RGB',
      psu: 'Ruix Titan 600W 80+ Efficiency',
      input: 'Acer OCC307',
      wireless: 'M.2 Wi-Fi 6E dan Bluetooth 5.3',
    }),
  },
  {
    id: 'pc-i7-12700f',
    listingId: '102737515922',
    slug: 'kss-pc-i7-12700f-rx-7600',
    name: 'PC Core i7-12700F + RX 7600',
    platform: 'Intel Core',
    description: 'PC rakitan dengan Core i7-12700F, Radeon RX 7600 8GB, RAM 16GB DDR4, dan SSD NVMe 512GB.',
    highlights: ['Core i7-12700F', 'RX 7600 8GB'],
    specs: specs({
      cpu: 'Core i7-12700F (cache 25MB, hingga 4,9GHz)',
      cooler: 'Thermalright Assassin X120R Digital',
      motherboard: 'MSI H610M S WiFi DDR4',
      gpu: 'AMD Radeon RX 7600 8GB GDDR6',
      ram: '16GB DDR4 PC21300 2666MHz',
      ssd: 'SSD NVMe ADATA Legend 710 512GB Gen3',
      case: 'Tecware VX Trinity + 3 fan ARGB',
      psu: 'Bezzera Ultimax 550W 80+ Bronze',
      input: 'Acer OCC307 berkabel',
      wireless: 'M.2 Wi-Fi 6E dan Bluetooth 5.3',
    }),
  },
  {
    id: 'pc-i7-14700kf',
    listingId: '15233395785',
    slug: 'kss-pc-i7-14700kf-rtx-5060-ti',
    name: 'PC Core i7-14700KF + RTX 5060 Ti',
    platform: 'Intel Core',
    description: 'PC rakitan dengan Core i7-14700KF, GeForce RTX 5060 Ti 8GB, RAM 32GB DDR4, dan SSD NVMe 1TB.',
    highlights: ['Core i7-14700KF', 'RTX 5060 Ti 8GB'],
    specs: specs({
      cpu: 'Core i7-14700KF (cache 33MB, hingga 5,4GHz)',
      cooler: 'Pendingin cair Enlight AVA 240mm ARGB',
      motherboard: 'ASUS PRIME B760M-A WIFI D4',
      gpu: 'NVIDIA RTX 5060 Ti 8GB GDDR7 dual fan',
      ram: 'Kingbank heatsink DDR4 32GB (16x2) 3200MHz',
      ssd: 'SSD NVMe ADATA Legend 860 1TB PCIe 4.0',
      case: 'MSI Forge 120A Airflow + 6 fan',
      psu: 'Segotep BN750 750W 80+ Bronze PCIe 5.1',
      input: 'Rapoo mechanical V500 dan mouse V16 RGB',
    }),
  },
  {
    id: 'pc-i9-14900k',
    listingId: '15277546458',
    slug: 'kss-pc-i9-14900k-rtx-5070',
    name: 'PC Core i9-14900K + RTX 5070',
    platform: 'Intel Core',
    description: 'PC rakitan dengan Core i9-14900K, GeForce RTX 5070 12GB, RAM 32GB DDR5, dan SSD NVMe 2TB.',
    highlights: ['Core i9-14900K', 'RTX 5070 12GB'],
    specs: specs({
      cpu: 'Core i9-14900K (cache 36MB, hingga 6,0GHz)',
      cooler: 'Pendingin cair Gamemax Iceberg 360 Digital White',
      motherboard: 'MSI PRO B760M-A WIFI DDR5',
      gpu: 'NVIDIA RTX 5070 12GB GDDR7 triple fan',
      ram: 'Team Expert DDR5 32GB (16x2) 6000MHz',
      ssd: 'SSD NVMe ADATA Elite 860 2TB M.2 PCIe 4.0',
      case: 'DarkFlash DY470 White ATX mid tower',
      psu: 'AIGO PMT 850W 80+ Gold PCIe 5.1 modular',
      input: 'Rapoo mechanical V500 dan mouse V16 RGB',
    }),
  },
  {
    id: 'pc-i5-14400-kantor',
    listingId: '102141987449',
    slug: 'kss-pc-i5-14400-kantor',
    name: 'PC Kantor Core i5-14400',
    platform: 'Intel Core',
    description: 'PC kantor siap pakai dengan Core i5-14400, grafis bawaan Intel UHD 730, RAM 8GB DDR5, dan SSD NVMe 500GB.',
    highlights: ['Core i5-14400', 'RAM 8GB DDR5'],
    specs: specs({
      cpu: 'Core i5-14400 (cache 20MB, hingga 4,6GHz)',
      cooler: 'CPU DA Fan air cooler Intel LGA1700',
      motherboard: 'MSI PRO H610M-E DDR5',
      gpu: 'Intel UHD Graphics 730 (grafis bawaan CPU)',
      ram: '8GB DDR5 4800MHz PC38400',
      ssd: 'SSD NVMe Team MP44L 500GB PCIe 4.0',
      case: 'PowerUP Coral Z1 + PSU 500 Watt',
      psu: 'PSU 500 Watt (satu paket dengan casing)',
      input: 'Keyboard dan mouse Fantech Go KM101',
      wireless: 'Adapter wireless antena TP-Link',
    }),
  },
  {
    id: 'paket-gold',
    listingId: '102553562141',
    slug: 'kss-paket-gold',
    name: 'Paket Gold',
    platform: 'Intel Core',
    description: 'PC gaming dengan Core Ultra 7 265K, GeForce RTX 3050 6GB, RAM 16GB DDR5, dan SSD NVMe 512GB PCIe 4.0.',
    highlights: ['Core Ultra 7 265K', 'RTX 3050 6GB'],
    specs: specs({
      cpu: 'Core Ultra 7 265K (cache 30MB, hingga 5,5GHz)',
      cooler: 'Ruix X6000 6 pipe tower',
      motherboard: 'MSI PRO chipset H810M NVMe',
      gpu: 'NVIDIA GeForce RTX 3050 6GB dual fan GDDR6',
      ram: '16GB DDR5 4800MHz PC38400',
      ssd: 'SSD NVMe TEAM T-FORCE G50 512GB PCIe 4.0',
      case: 'Paradox Ravenger + fan 17 inci ARGB',
      psu: 'Bezzera Ultimax 550W 80 Plus Bronze',
      input: 'Keyboard dan mouse Acer OCC307 kabel',
      wireless: 'Adapter wireless dongle dan Bluetooth 4.0',
    }),
  },
  {
    id: 'paket-platinum',
    listingId: '100839587531',
    slug: 'kss-paket-platinum',
    name: 'Paket Platinum',
    platform: 'Intel Core',
    description: 'PC gaming dengan Core i9-14900K, Radeon RX 9060 XT 16GB, RAM 32GB DDR4, dan SSD NVMe 1TB PCIe 4.0.',
    highlights: ['Core i9-14900K', 'RX 9060 XT 16GB'],
    specs: specs({
      cpu: 'Core i9-14900K (cache 36MB, hingga 6,0GHz)',
      cooler: 'Thermalright Assassin X120R Digital ARGB',
      motherboard: 'ASUS PRIME B760M-A WIFI D4',
      gpu: 'Gigabyte Radeon RX 9060 XT OC 16GB triple fan GDDR6',
      ram: 'Kingston Hyper DDR4 32GB (16GBx2) 3200MHz',
      ssd: 'SSD NVMe ADATA LEGEND 860 1TB PCIe 4.0',
      case: 'Cougar Gemini M tower gaming',
      psu: 'Segotep BN750 750W 80+ Bronze PCIe 5.1',
      input: 'Keyboard mekanik Rapoo V500 dan mouse V16 RGB',
      wireless: 'M.2 Wi-Fi 6E + Bluetooth 5.3',
    }),
  },];
