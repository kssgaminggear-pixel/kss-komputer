/**
 * Nilai awal konten, dibangun dari berkas repo yang sekarang dipakai situs.
 * Teks seksi disalin dari komponennya; B2/B3 yang menyambungkan komponen ke sini.
 */
import { DEFAULT_ABOUT, DEFAULT_FOOTER, DEFAULT_HOME_BLOCKS, defaultPolicy } from '@/lib/content/defaults';
import { DEFAULT_LABELS } from '@/lib/content/labels';
import { DEFAULT_WA } from '@/lib/content/wa';
import { staticBanners, staticHeroSlides } from '@/lib/content/static';
import { HOME_SECTION_IDS, type ContentKey, type ContentMap } from '@/lib/content/types';
import { DEFAULT_CONTACT } from '@/lib/contact';
import { SERVICE_FAQS, STORE_FAQS } from '@/lib/faq';

const BUILDERS: { [K in ContentKey]: () => ContentMap[K] } = {
  'site.wa': () => ({ ...DEFAULT_WA }),
  'site.labels': () => structuredClone(DEFAULT_LABELS),
  'home.blocks': () => structuredClone(DEFAULT_HOME_BLOCKS),
  'site.slots': () => ({}),
  'home.hero': staticHeroSlides,
  'promo.banners': staticBanners,
  'site.announcement': () => ({ enabled: false, text: '' }),
  'site.contact': () => ({ ...DEFAULT_CONTACT }),
  'site.faq': () => ({ service: [...SERVICE_FAQS], store: [...STORE_FAQS], checkout: [] }),
  'home.layout': () => ({ sections: HOME_SECTION_IDS.map((id) => ({ id, visible: true })) }),
  'site.copy': () => ({
    'home.services.title': 'Dikerjakan di meja teknisi',
    'home.services.sub': '',
    'home.packages.title': 'Sudah dirakit, tinggal pilih',
    'home.process.title': 'Dari cek sampai serah terima',
    'home.closing.title': 'Belum yakin spesifikasinya?',
    'home.closing.sub': 'Ceritakan kebutuhan dan budget Anda. Rakitan ditawarkan dengan satu harga total.',
    'toko.title': 'Toko KSS Komputer',
    'jasa.title': 'Rakit, servis & rawat PC',
    'paket.title': 'PC rakitan siap pakai',
  }),
  'site.footer': () => structuredClone(DEFAULT_FOOTER),
  'site.seo': () => ({}),
  'page.about': () => structuredClone(DEFAULT_ABOUT),
  'page.policy.syarat': () => defaultPolicy('syarat'),
  'page.policy.privasi': () => defaultPolicy('privasi'),
  'page.policy.garansi': () => defaultPolicy('garansi'),
  'page.policy.retur': () => defaultPolicy('retur'),
  'payment.bank': () => null,
  'invoice.settings': () => ({
    // Identitas penjual diisi admin; tidak ditebak dari data situs.
    sellerName: '',
    sellerAddress: '',
    isPkp: false,
    footerNote: '',
    dueDays: 1,
  }),
};

export function getStaticContent<K extends ContentKey>(key: K): ContentMap[K] {
  return BUILDERS[key]();
}
