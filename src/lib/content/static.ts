/**
 * Satu-satunya nilai awal hero dan banner, dibangun dari berkas repo. Dipakai mode `off`,
 * database yang belum pernah diterbitkan, dan cadangan saat semua slide lewat jadwal.
 */
import 'server-only';
import bannersJson from '../../../data/marketplace/banners.json';
import { DEFAULT_WHATSAPP_PHONE } from '@/lib/format';
import { getSlot } from '@/lib/media/slots';
import { getPublicServiceBySlug } from '@/lib/server-catalog';
import type { HeroSlide, MediaRef, PromoBanner } from './types';
import { DEFAULT_WA, fillWa } from './wa';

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

function slotMedia(id: string): MediaRef | undefined {
  const slot = getSlot(id);
  if (!slot) return undefined;
  const { desktop, mobile, alt, kind, focus, video } = slot;
  return { desktop, mobile, alt, kind, focus, video };
}

export function staticHeroSlides(): HeroSlide[] {
  return HERO.flatMap((config): HeroSlide[] => {
    const service = getPublicServiceBySlug(config.slug);
    const media = slotMedia(config.slot);
    if (!service || !media) return [];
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
          href: waLink(fillWa(DEFAULT_WA.booking, { layanan: service.title })),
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

/** Judul hanya label di editor (maks 60); teks yang dibacakan tetap `media.alt` utuh. */
const shortTitle = (value: string) => (value.length <= 60 ? value : value.slice(0, 61).replace(/\s+\S*$/, ''));

export function staticBanners(): PromoBanner[] {
  return (bannersJson as BannerRow[]).map((banner) => ({
    id: banner.id,
    title: shortTitle(banner.alt),
    href: banner.href,
    media: { desktop: banner.image, alt: banner.alt, kind: 'photo' },
    placement: 'both',
    startsAt: banner.activeFrom,
    endsAt: banner.activeUntil,
  }));
}
