'use client';

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight, MessageCircle, Pause, Play } from 'lucide-react';
import { SlotImage } from '@/components/ui/SlotImage';
import { AmbientVideo } from '@/components/ui/AmbientVideo';
import type { HeroSlide } from '@/lib/content/types';
import type { HeroFact } from '@/lib/content/static';
import { Price } from '@/components/ui/Price';
import { NAV_FORWARD, allowsVideoData } from '@/lib/motion';

// Sedikit di bawah panjang klip terpendek (7,9 dtk) agar tidak terlihat mengulang sebelum berganti.
const SLIDE_MS = 7900;
const SWIPE_PX = 40;
const REDUCED = '(prefers-reduced-motion: reduce)';

function subscribeMotion(notify: () => void) {
  const query = window.matchMedia(REDUCED);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
}

/** Di server dianggap mengurangi gerak, sehingga tidak ada animasi sebelum hydration. */
const useReducedMotion = () =>
  useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(REDUCED).matches,
    () => true
  );

/** Benar bila perangkat dan jaringan sanggup memutar video; di server dianggap tidak. */
const useVideoData = () => useSyncExternalStore(subscribeMotion, allowsVideoData, () => false);

export function HeroCarousel({ slides, facts = {} }: { slides: HeroSlide[]; facts?: Record<string, HeroFact> }) {
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  // Gambar slide lain baru dipasang setelah browser senggang agar tidak bersaing dengan LCP.
  const [allImages, setAllImages] = useState(false);
  const reducedMotion = useReducedMotion();
  const videoData = useVideoData();
  // Saat gerak dikurangi, video hanya berjalan atas permintaan pengunjung.
  const [videoAsked, setVideoAsked] = useState(false);
  const [videoOn, setVideoOn] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const onVideoFail = useCallback(() => setVideoFailed(true), []);
  const swipeStart = useRef<number | null>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const load = () => setAllImages(true);
    let idle = 0;
    let timer = 0;
    const schedule = () => {
      if ('requestIdleCallback' in window) idle = window.requestIdleCallback(load, { timeout: 3000 });
      else timer = setTimeout(load, 1500) as unknown as number;
    };
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
    return () => {
      window.removeEventListener('load', schedule);
      if (idle) window.cancelIdleCallback(idle);
      if (timer) clearTimeout(timer);
    };
  }, []);

  const total = slides.length;
  // Pengunjung biasa: video langsung berjalan dan slide berganti sendiri tanpa tombol jeda.
  // Gerak dikurangi: tetap diam; video hanya berjalan atas permintaan lewat tombol di bawah.
  const autoplay = !reducedMotion && total > 1;
  const offerVideo = reducedMotion && videoData && !videoFailed && Boolean(slides[index]?.media.video);

  /** Pilihan manual hanya memindahkan slide; hitungan waktu dan video berlanjut dari slide itu. */
  const choose = (next: number) => {
    setAllImages(true);
    setVideoOn(false);
    setIndex((next + total) % total);
  };

  const onTabKey = (event: React.KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (index + step + total) % total;
    choose(next);
    tabs.current[next]?.focus();
  };

  const hold = {
    onPointerEnter: (event: React.PointerEvent) => event.pointerType === 'mouse' && setHeld(true),
    onPointerLeave: () => setHeld(false),
    onFocus: () => setHeld(true),
    onBlur: () => setHeld(false),
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Layanan unggulan"
      // HP dan tablet: gambar di atas, teks di paper. Desktop: gambar penuh dengan teks di kiri bawah.
      className="relative mx-2 mt-2 touch-pan-y overflow-hidden [--hm:min(112vw,52svh)] md:mx-3 md:mt-3 md:[--hm:min(62vw,44svh)] lg:h-[clamp(600px,78vh,760px)] lg:rounded-xl lg:bg-block-ink"
      onPointerDown={(event) => {
        swipeStart.current = event.pointerType === 'mouse' ? null : event.clientX;
      }}
      onPointerUp={(event) => {
        if (swipeStart.current === null) return;
        const distance = event.clientX - swipeStart.current;
        swipeStart.current = null;
        if (Math.abs(distance) >= SWIPE_PX) choose(index + (distance < 0 ? 1 : -1));
      }}
    >
      {/* Judul halaman tetap sama saat slide berganti. Ruang kanan disisakan untuk label "Ilustrasi". */}
      <div className="kss-container pointer-events-none absolute inset-x-0 top-3 z-10 lg:top-7">
        <h1 className="inline-block max-w-[calc(100%-6rem)] rounded-md bg-ink/80 px-3 py-1.5 font-sans text-meta font-semibold sm:text-body-sm text-white">
          Servis, rakit &amp; upgrade PC di Mangga Dua
        </h1>
      </div>

      <div className="grid lg:block lg:h-full">
        {slides.map((slide, i) => {
          const active = i === index;
          const media = slide.media;
          const fact = facts[slide.id];
          return (
            <div
              key={slide.id}
              id={`hero-slide-${i}`}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} dari ${total}: ${slide.tab}`}
              inert={!active}
              className={`flex min-w-0 flex-col transition-opacity duration-500 [grid-area:1/1] lg:absolute lg:inset-0 ${
                active ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`}
            >
              <div
                data-hero-media
                className="relative h-[var(--hm)] shrink-0 overflow-hidden rounded-lg bg-block-ink lg:absolute lg:inset-0 lg:h-auto lg:rounded-none"
              >
                {(i === 0 || allImages) && (
                  <SlotImage
                    media={media}
                    sizes="(min-width: 1440px) 1416px, 100vw"
                    lcp={i === 0}
                    labelClassName="right-3 top-4 lg:right-6 lg:top-7"
                  />
                )}
                {media.video && (i === 0 || allImages) && (
                  <AmbientVideo
                    video={media.video}
                    focus={media.focus}
                    active={active && (reducedMotion ? videoOn : true)}
                    shown={active}
                    requested={reducedMotion && videoAsked}
                    onFail={onVideoFail}
                  />
                )}
              </div>
              {/* Scrim fungsional agar teks di atas foto tetap terbaca. */}
              <div
                aria-hidden
                className="absolute inset-0 hidden bg-[linear-gradient(90deg,rgb(20_20_20/0.94)_0%,rgb(20_20_20/0.76)_40%,rgb(20_20_20/0)_70%)] lg:block"
              />
              <div className="kss-container relative flex flex-1 flex-col pb-1 pt-4 lg:h-full lg:justify-end lg:pb-28 lg:pt-0">
                <div className="lg:max-w-[46rem]" {...hold}>
                  {slide.eyebrow && (
                    <p data-hero-text className="text-meta font-semibold text-orange-800 lg:text-body lg:text-orange-300">
                      {slide.eyebrow}
                    </p>
                  )}
                  <h2
                    data-hero-text
                    className="mt-1.5 max-w-[13ch] font-display text-[clamp(2.125rem,9.4vw,3.5rem)] font-extrabold leading-[0.98] tracking-[-0.035em] text-balance text-ink lg:mt-3 lg:text-display lg:text-white"
                  >
                    {slide.title}
                  </h2>
                  {slide.body && (
                    <p data-hero-text className="mt-4 hidden max-w-[48ch] text-body text-ink-soft md:block lg:text-zinc-200">
                      {slide.body}
                    </p>
                  )}
                  {fact && (
                    <p data-hero-text className="mt-3 flex flex-wrap items-baseline gap-x-2 text-body-sm text-ink-soft lg:text-zinc-200">
                      <span>{fact.duration}</span>
                      <span aria-hidden>·</span>
                      {fact.priceFrom ? (
                        <span className="flex items-baseline gap-1.5">
                          Mulai <Price value={fact.priceFrom} className="text-[17px] text-ink lg:text-white" />
                        </span>
                      ) : (
                        <span>Tanya harga lewat WhatsApp</span>
                      )}
                    </p>
                  )}
                  <div className="mt-4 flex gap-2 lg:mt-7">
                    <Link transitionTypes={NAV_FORWARD} href={slide.primary.href} className="kss-btn-primary h-12 flex-1 px-4 text-sm sm:flex-none sm:px-7">
                      {slide.primary.label}
                      <ArrowRight aria-hidden className="h-4 w-4" />
                    </Link>
                    {slide.secondary && (
                      <a
                        href={slide.secondary.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="kss-btn-wa h-12 flex-1 px-4 text-sm sm:flex-none sm:px-7 lg:bg-white lg:text-ink lg:hover:bg-zinc-200"
                      >
                        <MessageCircle aria-hidden className="h-4 w-4" />
                        {slide.secondary.label}
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* HP: titik di tepi bawah gambar (geser untuk berpindah). Desktop: pil bertulisan dengan bilah kemajuan. */}
      {total > 1 && (
        <div className="kss-container pointer-events-none absolute inset-x-0 top-[calc(var(--hm)-3.5rem)] flex items-center justify-between gap-3 lg:bottom-7 lg:top-auto lg:justify-start">
          <div className="pointer-events-auto flex items-center rounded-full bg-ink/75 px-2 lg:gap-2 lg:bg-transparent lg:px-0">
            {slides.map((slide, i) => {
              const active = i === index;
              return (
                <button
                  key={slide.id}
                  ref={(node) => {
                    tabs.current[i] = node;
                  }}
                  type="button"
                  aria-controls={`hero-slide-${i}`}
                  aria-current={active ? 'true' : undefined}
                  aria-label={slide.tab}
                  onClick={() => choose(i)}
                  onKeyDown={onTabKey}
                  className={`relative flex h-11 items-center justify-center overflow-hidden rounded-full px-1.5 text-body-sm font-semibold transition-colors lg:border lg:px-5 ${
                    active
                      ? 'lg:border-white lg:bg-white lg:text-ink'
                      : 'lg:border-white/45 lg:bg-ink/70 lg:text-white lg:hover:border-white'
                  }`}
                >
                  <span className="hidden lg:inline">{slide.tab}</span>
                  <span
                    className={`block h-1.5 overflow-hidden rounded-full lg:absolute lg:inset-x-5 lg:bottom-1.5 lg:h-0.5 lg:w-auto ${
                      active ? 'w-9 bg-white/35 lg:bg-ink/15' : 'w-5 bg-white/45 lg:hidden'
                    }`}
                  >
                    {active && (
                      <span
                        data-hero-progress
                        className="block h-full origin-left bg-white lg:bg-orange-600"
                        style={
                          autoplay
                            ? {
                                animation: `hero-progress ${SLIDE_MS}ms linear forwards`,
                                animationPlayState: held ? 'paused' : 'running',
                              }
                            : undefined
                        }
                        onAnimationEnd={() => setIndex((current) => (current + 1) % total)}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="pointer-events-auto flex shrink-0 gap-2">
            <button type="button" onClick={() => choose(index - 1)} aria-label="Slide sebelumnya" className={`${CONTROL} hidden lg:inline-flex`}>
              <ChevronLeft aria-hidden className="h-4 w-4" />
            </button>
            {offerVideo && (
              <button
                type="button"
                onClick={() => {
                  setVideoAsked(true);
                  setVideoOn((value) => !value);
                }}
                className={`${CONTROL_BASE} inline-flex gap-2 px-4 text-body-sm font-semibold`}
              >
                {videoOn ? <Pause aria-hidden className="h-4 w-4" /> : <Play aria-hidden className="h-4 w-4" />}
                {videoOn ? 'Jeda video' : 'Putar video'}
              </button>
            )}
            <button type="button" onClick={() => choose(index + 1)} aria-label="Slide berikutnya" className={`${CONTROL} hidden lg:inline-flex`}>
              <ChevronRight aria-hidden className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

const CONTROL_BASE =
  'h-11 items-center justify-center rounded-full border border-white/40 bg-ink/70 text-white transition-colors hover:border-white';
const CONTROL = `w-11 ${CONTROL_BASE}`;
