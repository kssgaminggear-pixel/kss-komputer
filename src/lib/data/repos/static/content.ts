/**
 * Nilai awal konten, dibangun dari berkas repo yang sekarang dipakai situs.
 * Teks seksi disalin dari komponennya; B2/B3 yang menyambungkan komponen ke sini.
 */
import bannersJson from '../../../../../data/marketplace/banners.json';
import type { ContentKey, ContentMap, HeroSlide, MediaRef } from '@/lib/content/types';
import {
  ADMIN_WHATSAPP,
  STORE_ADDRESS,
  STORE_AREA,
  STORE_NAME,
  STORE_OPERATIONAL_HOURS,
  TOKOPEDIA_STORE_URL,
} from '@/lib/constants';
import { SERVICE_FAQS, STORE_FAQS } from '@/lib/faq';
import { DEFAULT_WHATSAPP_PHONE } from '@/lib/format';
import { getSlot } from '@/lib/media/slots';
import { getPublicServiceBySlug } from '@/lib/server-catalog';

/** Sama dengan urutan di `HomeHeroServices`. */
const HERO_SLIDES = [
  { slug: 'service-troubleshoot-hardware', tab: 'Servis & troubleshoot', slot: 'home.hero.servis' },
  { slug: 'rakit-pc-custom', tab: 'Rakit PC custom', slot: 'home.hero.rakit' },
  { slug: 'deep-cleaning-repaste', tab: 'Perawatan & upgrade', slot: 'home.hero.rawat' },
];

const firstSentence = (value: string) => value.match(/^.*?[.!?](?=\s|$)/u)?.[0] ?? value;

function slotMedia(id: string): MediaRef | undefined {
  const slot = getSlot(id);
  if (!slot) return undefined;
  const { desktop, mobile, alt, kind, focus, video } = slot;
  return { desktop, mobile, alt, kind, focus, video };
}

function heroSlides(): HeroSlide[] {
  return HERO_SLIDES.flatMap((config) => {
    const service = getPublicServiceBySlug(config.slug);
    const media = slotMedia(config.slot);
    if (!service || !media) return [];
    const chat = `Halo KSS Komputer, saya ingin booking layanan: *${service.title}*`;
    return [
      {
        id: config.slug,
        tab: config.tab,
        title: service.title,
        body: firstSentence(service.description),
        primary: { label: 'Lihat layanan', href: `/jasa/${config.slug}` },
        secondary: {
          label: 'Chat teknisi',
          href: `https://wa.me/${DEFAULT_WHATSAPP_PHONE}?text=${encodeURIComponent(chat)}`,
        },
        media,
      },
    ];
  });
}

interface BannerRow {
  id: string;
  image: string;
  alt: string;
  href: string;
  activeFrom?: string;
  activeUntil?: string;
}

const BUILDERS: { [K in ContentKey]: () => ContentMap[K] } = {
  'home.hero': heroSlides,
  'promo.banners': () =>
    (bannersJson as BannerRow[]).map((banner) => ({
      id: banner.id,
      // Judul editor maks 60 karakter; teks tampil tetap dari alt utuh.
      title: banner.alt.length <= 60 ? banner.alt : banner.alt.slice(0, 61).replace(/\s+\S*$/, ''),
      href: banner.href,
      media: { desktop: banner.image, alt: banner.alt, kind: 'photo' },
      placement: 'toko',
      startsAt: banner.activeFrom,
      endsAt: banner.activeUntil,
    })),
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
