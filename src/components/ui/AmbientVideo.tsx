'use client';

import React, { useEffect, useRef, useState } from 'react';
import { REDUCED_MOTION, allowsAmbientVideo, allowsVideoData } from '@/lib/motion';
import type { MediaSlot, SlotVideo } from '@/lib/media/slots';

const NARROW = '(max-width: 767px)';

type Screen = 'mobile' | 'desktop';

export interface AmbientVideoProps {
  video: SlotVideo;
  /** Harus sama dengan potongan gambar di bawahnya agar video menindih tepat. */
  focus?: MediaSlot['focus'];
  /** Salah bila slide tidak tampil atau pengunjung menekan jeda. */
  active: boolean;
  /** Salah bila slide tersembunyi; klip lalu diputar ulang dari awal saat tampil lagi. */
  shown?: boolean;
  /** Pengunjung menekan "Putar video", jadi pengaturan kurangi gerak tidak lagi menahan video. */
  requested?: boolean;
  onFail?: () => void;
}

/**
 * Video tanpa suara di atas gambar slot. Gambar tetap menjadi tampilan utama:
 * elemen video baru dibuat setelah halaman selesai dimuat, dan tidak dibuat sama sekali
 * saat hemat data, perangkat lemah, atau jaringan lambat. Saat gerak dikurangi, elemen hanya
 * dibuat bila pengunjung memintanya.
 */
export function AmbientVideo({ video, focus, active, shown = true, requested = false, onFail }: AmbientVideoProps) {
  const [screen, setScreen] = useState<Screen | null>(null);
  const [inView, setInView] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);
  const [created, setCreated] = useState(false);
  const [failed, setFailed] = useState(false);
  const [liveSrc, setLiveSrc] = useState('');
  const box = useRef<HTMLSpanElement>(null);
  const player = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const narrow = window.matchMedia(NARROW);
    const reduced = window.matchMedia(REDUCED_MOTION);
    let idle = 0;
    let timer = 0;
    const update = () => {
      const allowed = requested ? allowsVideoData() : allowsAmbientVideo();
      setScreen(allowed ? (narrow.matches ? 'mobile' : 'desktop') : null);
    };
    const start = () => {
      update();
      narrow.addEventListener('change', update);
      reduced.addEventListener('change', update);
    };
    const schedule = () => {
      if ('requestIdleCallback' in window) idle = window.requestIdleCallback(start, { timeout: 3000 });
      else timer = setTimeout(start, 1500) as unknown as number;
    };
    // Permintaan pengunjung dijalankan tanpa menunggu browser senggang.
    if (requested) timer = setTimeout(start, 0) as unknown as number;
    else if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
    return () => {
      window.removeEventListener('load', schedule);
      if (idle) window.cancelIdleCallback(idle);
      if (timer) clearTimeout(timer);
      narrow.removeEventListener('change', update);
      reduced.removeEventListener('change', update);
    };
  }, [requested]);

  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.intersectionRatio >= 0.5), {
      threshold: [0, 0.5],
    });
    observer.observe(node);
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const clip = screen ? video[screen] : undefined;
  const shouldPlay = Boolean(clip) && active && inView && tabVisible;
  // Sekali dibuat, elemen dipertahankan agar berkas tidak diunduh ulang.
  if (shouldPlay && !created) setCreated(true);
  const mounted = created && !failed ? clip : undefined;

  useEffect(() => {
    if (failed) onFail?.();
  }, [failed, onFail]);

  useEffect(() => {
    const element = player.current;
    if (!element || !shouldPlay) return;
    element.muted = true;
    element.play().catch((error: unknown) => {
      // AbortError berarti dijeda sebelum sempat mulai; selain itu pemutaran ditolak.
      if (!(error instanceof DOMException && error.name === 'AbortError')) setFailed(true);
    });
    return () => element.pause();
  }, [shouldPlay, mounted?.mp4]);

  // Ditunda sampai pudar slide selesai (500 ms) agar tidak terlihat meloncat.
  useEffect(() => {
    if (shown) return;
    const timer = setTimeout(() => {
      if (player.current) player.current.currentTime = 0;
    }, 500);
    return () => clearTimeout(timer);
  }, [shown]);

  return (
    <span ref={box} aria-hidden className="pointer-events-none absolute inset-0 block">
      {mounted && (
        <video
          key={mounted.mp4}
          ref={player}
          muted
          loop
          playsInline
          preload="none"
          disablePictureInPicture
          tabIndex={-1}
          onPlaying={() => setLiveSrc(mounted.mp4)}
          style={{ '--focus': focus?.[screen ?? 'mobile'] ?? '50% 50%' } as React.CSSProperties}
          className={`h-full w-full object-cover transition-opacity duration-200 [object-position:var(--focus)] ${
            liveSrc === mounted.mp4 ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {mounted.webm && <source src={mounted.webm} type="video/webm" />}
          <source src={mounted.mp4} type="video/mp4" onError={() => setFailed(true)} />
        </video>
      )}
    </span>
  );
}
