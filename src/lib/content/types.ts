/** Kontrak konten publik (docs/PLATFORM_PLAN.md §1.6). */
import type { SlotVideo } from '@/lib/media/slots';

export interface MediaRef {
  desktop: string;
  mobile?: string;
  alt: string;
  /** `illustration` selalu diberi label "Ilustrasi". */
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

export interface PromoBanner {
  id: string;
  title: string;
  href: string;
  media: MediaRef;
  placement: 'home' | 'toko' | 'both';
  startsAt?: string;
  endsAt?: string;
}

export interface FaqItem {
  q: string;
  a: string;
}
