'use client';

import { useEffect } from 'react';
import { isLiteDevice } from '@/lib/motion';

/**
 * Menandai perangkat lemah untuk CSS, dan mencatat titik tengah layar saat tautan diklik
 * agar halaman lama yang sudah digulir tetap berputar di sekitar bagian yang terlihat.
 */
export function MotionPolicy() {
  useEffect(() => {
    const root = document.documentElement;
    if (isLiteDevice()) root.dataset.motion = 'lite';
    const remember = () => {
      const shell = document.getElementById('konten');
      const top = shell?.getBoundingClientRect().top ?? 0;
      root.style.setProperty('--pg-origin-old', `${Math.round(window.innerHeight / 2 - top)}px`);
    };
    document.addEventListener('click', remember, true);
    return () => document.removeEventListener('click', remember, true);
  }, []);

  return null;
}
