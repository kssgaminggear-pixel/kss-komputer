/** Kontrak konten yang bisa diubah dari admin (docs/PLATFORM_PLAN.md §1.6). */
import type { SlotVideo } from '@/lib/media/slots';

export interface MediaRef {
  desktop: string;
  mobile?: string;
  alt: string;
  /** `illustration` → label "Ilustrasi" otomatis. */
  kind: 'photo' | 'illustration';
  focus?: { desktop?: string; mobile?: string };
  video?: SlotVideo;
  width?: number;
  height?: number;
  mediaId?: string;
}

export interface Cta {
  label: string;
  href: string;
}

export interface HeroSlide {
  id: string;
  tab: string;
  eyebrow?: string;
  title: string;
  body?: string;
  primary: Cta;
  secondary?: Cta;
  media: MediaRef;
  startsAt?: string;
  endsAt?: string;
}

/** Durasi dan harga mulai jasa yang ditautkan slide; dihitung server, tidak disimpan. */
export interface HeroFact {
  duration: string;
  priceFrom?: number;
}

export interface PromoBanner {
  id: string;
  title: string;
  href: string;
  media: MediaRef;
  placement: 'home' | 'toko' | 'both';
  startsAt?: string;
  endsAt?: string;
}

export interface Announcement {
  enabled: boolean;
  text: string;
  href?: string;
}

export interface SiteContact {
  whatsapp: string;
  address: string;
  area: string;
  hours: string;
  mapsUrl?: string;
  tokopediaUrl: string;
  email?: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface FaqGroups {
  service: FaqItem[];
  store: FaqItem[];
  checkout: FaqItem[];
}

export const HOME_SECTION_IDS = [
  'hero',
  'trust',
  'services',
  'packages',
  'bedah3d',
  'process',
  'shop',
  'faq',
  'closing',
] as const;
export type HomeSectionId = (typeof HOME_SECTION_IDS)[number];

export interface HomeLayout {
  sections: { id: HomeSectionId; visible: boolean }[];
}

/** Daftar ditutup; tambah kunci lewat PR. */
export const COPY_KEYS = [
  'home.services.title',
  'home.services.sub',
  'home.packages.title',
  'home.process.title',
  'home.closing.title',
  'home.closing.sub',
  'toko.title',
  'jasa.title',
  'paket.title',
] as const;
export type CopyKey = (typeof COPY_KEYS)[number];

export interface BankAccount {
  bank: string;
  number: string;
  holder: string;
  note?: string;
}

export interface InvoiceSettings {
  sellerName: string;
  sellerAddress: string;
  npwp?: string;
  isPkp: boolean;
  footerNote: string;
  dueDays: number;
}

export interface ContentMap {
  'home.hero': HeroSlide[];
  'promo.banners': PromoBanner[];
  'site.announcement': Announcement;
  'site.contact': SiteContact;
  'site.faq': FaqGroups;
  'home.layout': HomeLayout;
  'site.copy': Record<CopyKey, string>;
  'payment.bank': BankAccount | null;
  'invoice.settings': InvoiceSettings;
}

export type ContentKey = keyof ContentMap;
