'use client';

import { useEffect } from 'react';

/** Memindahkan fokus dan gulir ke judul hasil saat hasil baru tampil. */
export function ScrollToResults({ targetId }: { targetId: string }) {
  useEffect(() => {
    const target = document.getElementById(targetId);
    if (!target) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    target.focus({ preventScroll: true });
  }, [targetId]);
  return null;
}
