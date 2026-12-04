import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { getStorageStatus } from '@/lib/data/mode';
import { getContent } from './get';
import { isLive, todayWib } from './schedule';
import { staticBanners, staticHeroSlides } from './static';
import type { HeroSlide, PromoBanner } from './types';

const off = () => getStorageStatus().mode === 'off';

async function scheduledHero(): Promise<HeroSlide[]> {
  'use cache';
  cacheTag('content:home.hero');
  cacheLife('hours');
  const today = todayWib();
  const slides = (await getContent('home.hero')).filter((slide) => isLive(slide, today));
  // Beranda tidak boleh kehilangan hero (dan H1) hanya karena semua jadwal lewat.
  return slides.length > 0 ? slides : staticHeroSlides();
}

async function scheduledHomeBanners(): Promise<PromoBanner[]> {
  'use cache';
  cacheTag('content:promo.banners');
  cacheLife('hours');
  const today = todayWib();
  return (await getContent('promo.banners')).filter(
    (banner) => banner.placement !== 'toko' && isLive(banner, today)
  );
}

/** Slide yang sedang tayang. Jadwal diperiksa tiap jam tanpa terbit ulang. */
export async function getLiveHero(): Promise<HeroSlide[]> {
  return off() ? staticHeroSlides() : scheduledHero();
}

export async function getHomeBanners(): Promise<PromoBanner[]> {
  // Mode `off`: Beranda tetap statis, jadi banner bertanggal dilewati.
  return off() ? staticBanners().filter((banner) => !banner.startsAt && !banner.endsAt) : scheduledHomeBanners();
}
