/**
 * Nilai awal konten, dibangun dari berkas repo yang sekarang dipakai situs.
 * Teks seksi disalin dari komponennya; B2/B3 yang menyambungkan komponen ke sini.
 */
import { staticBanners, staticHeroSlides } from '@/lib/content/static';
import type { ContentKey, ContentMap } from '@/lib/content/types';
import {
  ADMIN_WHATSAPP,
  STORE_ADDRESS,
  STORE_AREA,
  STORE_NAME,
  STORE_OPERATIONAL_HOURS,
  TOKOPEDIA_STORE_URL,
} from '@/lib/constants';
import { SERVICE_FAQS, STORE_FAQS } from '@/lib/faq';

const BUILDERS: { [K in ContentKey]: () => ContentMap[K] } = {
  'home.hero': staticHeroSlides,
  'promo.banners': staticBanners,
  'site.announcement': () => ({ enabled: false, text: '' }),
  'site.contact': () => ({
    whatsapp: ADMIN_WHATSAPP,
    address: STORE_ADDRESS,
    area: STORE_AREA,
    hours: STORE_OPERATIONAL_HOURS,
    tokopediaUrl: TOKOPEDIA_STORE_URL,
  }),
  'site.faq': () => ({ service: [...SERVICE_FAQS], store: [...STORE_FAQS], checkout: [] }),
  'home.layout': () => ({
    sections: [
      { id: 'hero', visible: true },
      { id: 'services', visible: true },
      { id: 'bedah3d', visible: true },
      { id: 'process', visible: true },
      { id: 'closing', visible: true },
      { id: 'shop', visible: true },
      { id: 'faq', visible: true },
      { id: 'trust', visible: false },
      { id: 'packages', visible: false },
    ],
  }),
  'site.copy': () => ({
    'home.services.title': 'Layanan jasa rakit, servis & maintenance',
    'home.services.sub':
      'Dari rakit PC baru sampai servis dan perawatan. Lihat durasi dan biaya jasanya, lalu booking lewat WhatsApp.',
    'home.packages.title': 'PC siap pakai',
    'home.process.title': 'Dari cek sampai serah terima',
    'home.closing.title': 'Belum yakin spesifikasinya?',
    'home.closing.sub': 'Ceritakan kebutuhan dan budget Anda. Rakitan ditawarkan dengan satu harga total.',
    'toko.title': 'Toko KSS Komputer',
    'jasa.title': 'Rakit, servis & rawat PC',
    'paket.title': 'Paket PC rakitan siap pakai',
  }),
  'payment.bank': () => null,
  'invoice.settings': () => ({
    sellerName: STORE_NAME,
    sellerAddress: STORE_ADDRESS,
    isPkp: false,
    footerNote: 'Bukan faktur pajak.',
    dueDays: 1,
  }),
};

export function getStaticContent<K extends ContentKey>(key: K): ContentMap[K] {
  return BUILDERS[key]();
}
