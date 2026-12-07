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
  /** Akun sosial toko; tampil di footer dan masuk `sameAs` JSON-LD. */
  socials?: SocialLink[];
}

export interface SocialLink {
  label: string;
  href: string;
}

/** Footer situs. Nilai awal sama dengan teks yang dulu tertulis di komponen. */
export interface FooterContent {
  description: string;
  links: Cta[];
  distributors: { name: string; brands: string }[];
  /** Kolom "Garansi". Isi sepenuhnya dari pemilik. */
  warranty: string;
  /** Teks pendek di bilah bawah. */
  warrantyShort: string;
  payment: string;
}

export const ABOUT_AREA_ICONS = ['wrench', 'cpu', 'gauge', 'package'] as const;
export type AboutAreaIcon = (typeof ABOUT_AREA_ICONS)[number];

/** Halaman Tentang kami. `story` kosong berarti bagian itu tidak tampil. */
export interface AboutContent {
  hero: { title: string; body: string; image?: MediaRef };
  story: { title: string; body: string };
  standards: { title: string; body: string; slot: string; image?: MediaRef }[];
  areas: { title: string; text: string; icon: AboutAreaIcon }[];
  team: { role: string; focus: string }[];
}

export const POLICY_SLUGS = ['syarat', 'privasi', 'garansi', 'retur'] as const;
export type PolicySlug = (typeof POLICY_SLUGS)[number];
export type PolicyKey = `page.policy.${PolicySlug}`;

/** Isi kebijakan ditulis pemilik. `body` kosong berarti "belum terbit". */
export interface PolicyPage {
  title: string;
  /** Deskripsi meta (SEO); boleh kosong. */
  description: string;
  body: string;
}

export const SEO_PAGE_IDS = ['home', 'paket-rakitan', 'toko', 'jasa', 'tentang-kami', 'konsultasi'] as const;
export type SeoPageId = (typeof SEO_PAGE_IDS)[number];

/** Hanya nilai yang diubah admin; kosong berarti memakai bawaan di `seo-defaults.ts`. */
export type SeoOverrides = Partial<Record<SeoPageId, { title?: string; description?: string; ogImage?: string }>>;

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

/** Pesan WhatsApp tombol publik. Placeholder ditulis `{nama}`; daftar tiap kunci ada di `wa.ts`. */
export const WA_KEYS = [
  'general',
  'consult',
  'booking',
  'serviceAsk',
  'productAsk',
  'orderAsk',
  'trackAsk',
  'ticketAsk',
  'forgotPassword',
  'quoteSend',
] as const;
export type WaKey = (typeof WA_KEYS)[number];
export type WaTemplates = Record<WaKey, string>;

export const ORDER_STATUS_KEYS = [
  'awaiting_shipping_quote',
  'awaiting_payment',
  'payment_review',
  'paid',
  'processing',
  'ready_for_pickup',
  'shipped',
  'completed',
  'cancelled',
  'expired',
  'refunded',
] as const;
export type OrderStatusKey = (typeof ORDER_STATUS_KEYS)[number];

export const SERVICE_STAGE_KEYS = [
  'received',
  'diagnosis',
  'awaiting_approval',
  'repairing',
  'testing',
  'ready',
  'completed',
  'cancelled',
] as const;
export type ServiceStageKey = (typeof SERVICE_STAGE_KEYS)[number];

/** Nama status yang dilihat pelanggan dan admin. Urutan dan warna status tetap di kode. */
export interface SiteLabels {
  orderStatus: Record<OrderStatusKey, string>;
  serviceStage: Record<ServiceStageKey, string>;
}

export const TRUST_ICONS = ['map-pin', 'clock', 'activity', 'shield-check', 'wrench', 'package'] as const;
export type TrustIcon = (typeof TRUST_ICONS)[number];

/** `address` dan `hours` mengikuti Kontak; judul dan detail diisi hanya untuk `text`. */
export interface TrustItem {
  icon: TrustIcon;
  kind: 'address' | 'hours' | 'text';
  title: string;
  detail: string;
}

export interface ProcessStep {
  title: string;
  detail: string;
  /** Id slot gambar (lihat Pustaka media > Slot gambar). */
  slot: string;
}

/** Blok beranda Info toko dan Alur pengerjaan. Urutan dan tampil-sembunyi lewat Susunan beranda. */
export interface HomeBlocks {
  trust: TrustItem[];
  process: ProcessStep[];
}

/** Gambar pengganti per slot bawaan; slot tanpa isian tetap memakai gambar bawaan. */
export type SlotOverrides = Record<string, MediaRef>;

export interface ContentMap {
  'site.wa': WaTemplates;
  'site.labels': SiteLabels;
  'home.blocks': HomeBlocks;
  'site.slots': SlotOverrides;
  'home.hero': HeroSlide[];
  'promo.banners': PromoBanner[];
  'site.announcement': Announcement;
  'site.contact': SiteContact;
  'site.faq': FaqGroups;
  'home.layout': HomeLayout;
  'site.copy': Record<CopyKey, string>;
  'payment.bank': BankAccount | null;
  'invoice.settings': InvoiceSettings;
  'site.footer': FooterContent;
  'site.seo': SeoOverrides;
  'page.about': AboutContent;
  'page.policy.syarat': PolicyPage;
  'page.policy.privasi': PolicyPage;
  'page.policy.garansi': PolicyPage;
  'page.policy.retur': PolicyPage;
}

export type ContentKey = keyof ContentMap;
