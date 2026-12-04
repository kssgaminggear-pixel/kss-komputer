/**
 * Isi Beranda dari data yang ada di kode. HANYA diimpor dari Server Component.
 * Nanti digantikan konten yang diatur admin tanpa mengubah komponen.
 */
import bannersJson from '../../../data/marketplace/banners.json';
import { DEFAULT_WHATSAPP_PHONE } from '@/lib/format';
import { SERVICE_FAQS } from '@/lib/faq';
import { getSlot } from '@/lib/media/slots';
import type { ServicePackage } from '@/lib/types';
import type { FaqItem, HeroSlide, PromoBanner } from './types';

/** Urutan slide: servis di depan karena Beranda berfokus pada jasa. */
const HERO = [
  {
    slug: 'service-troubleshoot-hardware',
    tab: 'Servis & troubleshoot',
    slot: 'home.hero.servis',
    title: 'PC bermasalah? Kami cari sebabnya.',
  },
  { slug: 'rakit-pc-custom', tab: 'Rakit PC custom', slot: 'home.hero.rakit', title: 'Rakit PC sesuai kebutuhan Anda.' },
  {
    slug: 'deep-cleaning-repaste',
    tab: 'Perawatan & upgrade',
    slot: 'home.hero.rawat',
    title: 'Bersih, adem, siap kerja lagi.',
  },
];

const firstSentence = (text: string) => text.match(/^.*?[.!?](?=\s|$)/u)?.[0] ?? text;

const waLink = (text: string) => `https://wa.me/${DEFAULT_WHATSAPP_PHONE}?text=${encodeURIComponent(text)}`;

export interface HeroFact {
  duration: string;
  priceFrom?: number;
}

export interface StaticHomeContent {
  hero: HeroSlide[];
  /** Durasi dan harga jasa tiap slide, kuncinya `HeroSlide.id`. */
  heroFacts: Record<string, HeroFact>;
  banners: PromoBanner[];
  faq: FaqItem[];
}

export function buildStaticHomeContent(services: ServicePackage[]): StaticHomeContent {
  const heroFacts: Record<string, HeroFact> = {};
  const hero = HERO.flatMap((config): HeroSlide[] => {
    const service = services.find((item) => item.slug === config.slug);
    const media = getSlot(config.slot);
    if (!service || !media) return [];
    heroFacts[service.slug] = { duration: service.duration, priceFrom: service.price };
    return [
      {
        id: service.slug,
        tab: config.tab,
        eyebrow: service.title,
        title: config.title,
        body: firstSentence(service.description),
        primary: { label: 'Lihat layanan', href: `/jasa/${service.slug}` },
        secondary: {
          label: 'Chat teknisi',
          href: waLink(`Halo KSS Komputer, saya ingin booking layanan: *${service.title}*`),
        },
        media,
      },
    ];
  });

  // Banner bertanggal dilewati: halaman statis tidak bisa menilai kedaluwarsa.
  const banners = (bannersJson as { id: string; image: string; alt: string; href: string; activeUntil?: string }[])
    .filter((banner) => !banner.activeUntil)
    .map(
      (banner): PromoBanner => ({
        id: banner.id,
        title: banner.alt,
        href: banner.href,
        media: { desktop: banner.image, alt: banner.alt, kind: 'photo' },
        placement: 'both',
      })
    );

  return { hero, heroFacts, banners, faq: SERVICE_FAQS };
}
