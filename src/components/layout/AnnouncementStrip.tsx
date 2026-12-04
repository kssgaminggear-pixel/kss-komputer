'use client';

import React, { useSyncExternalStore } from 'react';
import { ArrowRight, X } from 'lucide-react';

const KEY = 'kss-pengumuman-ditutup';
const EVENT = 'kss-pengumuman';

function subscribe(notify: () => void) {
  window.addEventListener(EVENT, notify);
  return () => window.removeEventListener(EVENT, notify);
}

function dismissed(): string {
  try {
    return localStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
}

/** Ditutup per teks: pengumuman baru tampil lagi. */
export function AnnouncementStrip({ text, href }: { text: string; href?: string }) {
  const closed = useSyncExternalStore(subscribe, dismissed, () => '') === text;
  if (closed) return null;
  return (
    <div data-announcement className="flex min-h-9 items-center bg-ink pl-4 text-body-sm font-semibold text-white">
      <p className="min-w-0 flex-1 py-1.5 text-center">
        {href ? (
          <a href={href} className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline">
            {text}
            <ArrowRight aria-hidden className="h-3.5 w-3.5 shrink-0" />
          </a>
        ) : (
          text
        )}
      </p>
      <button
        type="button"
        aria-label="Tutup pengumuman"
        onClick={() => {
          try {
            localStorage.setItem(KEY, text);
          } catch {
            return;
          }
          window.dispatchEvent(new Event(EVENT));
        }}
        className="flex h-9 w-11 shrink-0 items-center justify-center"
      >
        <X aria-hidden className="h-4 w-4" />
      </button>
    </div>
  );
}
