'use client';

import React, { useEffect } from 'react';

/** Pemberitahuan singkat. Wilayah aria-live selalu terpasang agar pesan baru dibacakan. */
export function Toast({ message, onDone, duration = 4000 }: { message: string | null; onDone: () => void; duration?: number }) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onDone, duration);
    return () => clearTimeout(timer);
  }, [message, onDone, duration]);

  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 md:bottom-6">
      {message && <p className="rounded-full bg-ink px-4 py-2.5 text-body-sm font-semibold text-white shadow-float">{message}</p>}
    </div>
  );
}
