'use client';

import React, { useState, useSyncExternalStore } from 'react';
import { Monitor, Smartphone } from 'lucide-react';
import { MediaImage } from '@/components/ui/MediaImage';
import type { MediaRef } from '@/lib/content/types';

export type Device = 'mobile' | 'desktop';

const NARROW = '(max-width: 767px)';
function subscribe(notify: () => void) {
  const query = window.matchMedia(NARROW);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
}

/** Bingkai contoh dengan sakelar HP/desktop. Tampilan persis dilihat lewat tombol "Pratinjau". */
export function DevicePreview({ children, note }: { children: (device: Device) => React.ReactNode; note?: string }) {
  // Bawaan mengikuti layar yang dipakai admin; pilihan manual mengalahkannya.
  const narrow = useSyncExternalStore(subscribe, () => window.matchMedia(NARROW).matches, () => false);
  const [chosen, setDevice] = useState<Device | null>(null);
  const device = chosen ?? (narrow ? 'mobile' : 'desktop');
  const options = [
    ['desktop', 'Desktop', Monitor],
    ['mobile', 'HP', Smartphone],
  ] as const;
  return (
    <section aria-label="Contoh tampilan" className="rounded-lg border border-line bg-paper-deep p-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-body-sm font-semibold text-ink">Contoh tampilan</h2>
        <div className="flex gap-1">
          {options.map(([key, text, Icon]) => (
            <button
              key={key}
              type="button"
              aria-pressed={device === key}
              onClick={() => setDevice(key)}
              className={`kss-chip h-9 gap-1.5 ${device === key ? 'kss-chip-active' : ''}`}
            >
              <Icon aria-hidden className="h-3.5 w-3.5" />
              {text}
            </button>
          ))}
        </div>
      </div>
      <div className={`mx-auto mt-3 ${device === 'mobile' ? 'max-w-[300px]' : ''}`}>{children(device)}</div>
      <p className="mt-2 text-meta text-ink-soft">{note ?? 'Contoh ringkas. Tombol Pratinjau menampilkan situs sebenarnya.'}</p>
    </section>
  );
}

/** Gambar sesuai perangkat contoh, dengan label Ilustrasi seperti di situs. */
export function PreviewMedia({ media, device, sizes = '600px' }: { media: MediaRef; device: Device; sizes?: string }) {
  const mobile = device === 'mobile' && media.mobile;
  const focus = (device === 'mobile' ? media.focus?.mobile : media.focus?.desktop) ?? '50% 50%';
  return (
    <span className="absolute inset-0 block bg-zinc-900 [&_img]:[object-position:var(--focus)]" style={{ '--focus': focus } as React.CSSProperties}>
      <MediaImage src={mobile ? media.mobile : media.desktop} alt={media.alt} sizes={sizes} />
      {media.kind === 'illustration' && <span className="kss-tag kss-tag-on-dark absolute right-2 top-2">Ilustrasi</span>}
    </span>
  );
}
