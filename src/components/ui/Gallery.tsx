'use client';

import React, { useId, useRef, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { Lightbox, type LightboxImage } from '@/components/ui/Lightbox';
import { MediaImage } from '@/components/ui/MediaImage';
import { Morph } from '@/components/ui/Morph';
import { PcbLines } from '@/components/ui/PcbLines';

export interface GalleryProps {
  images: LightboxImage[];
  /** Tab tambahan di strip, mis. model 3D. */
  extra?: { label: string; icon: React.ReactNode; content: React.ReactNode };
  /** `unit`: foto unit kecil di panggung gelap 4:3. `square`: foto produk 1:1. */
  variant: 'unit' | 'square';
  morphName?: string;
}

/** Lebar asli potongan foto unit paket. */
const UNIT_WIDTH = 240;

/**
 * Gambar utama + strip tab. Klik gambar membuka lightbox.
 * Strip dipakai dengan panah kiri/kanan (pola tab); hanya muncul bila isinya lebih dari satu.
 */
export function Gallery({ images, extra, variant, morphName }: GalleryProps) {
  const [selected, setSelected] = useState(0);
  const [zoomed, setZoomed] = useState<number | null>(null);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const id = useId();
  const unit = variant === 'unit';
  const total = images.length + (extra ? 1 : 0);
  const isExtra = Boolean(extra) && selected === images.length;
  const image = images[selected] ?? images[0];

  const move = (event: React.KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (selected + step + total) % total;
    setSelected(next);
    tabs.current[next]?.focus();
  };

  const picture = (
    <span
      className={
        unit
          ? 'relative block aspect-[4/5] h-[90%] max-h-[300px] overflow-hidden rounded-md shadow-float'
          : 'absolute inset-0 block'
      }
    >
      <MediaImage
        src={image.src}
        alt={image.alt}
        lcp
        sizes={unit ? `${UNIT_WIDTH}px` : '(min-width:1024px) 600px, 100vw'}
        className={unit ? 'object-cover' : 'object-contain'}
        fallbackLabel="Foto belum tersedia"
      />
    </span>
  );

  return (
    <div className="min-w-0">
      <div id={`${id}-panel`} role={total > 1 ? 'tabpanel' : undefined} aria-labelledby={total > 1 ? `${id}-tab-${selected}` : undefined}>
        {isExtra ? (
          extra!.content
        ) : (
          <button
            type="button"
            data-gallery-main
            data-paket-foto={unit ? '' : undefined}
            onClick={() => setZoomed(selected)}
            aria-label={`Perbesar ${image.alt}`}
            className={`kss-focusable group relative flex w-full cursor-zoom-in items-center justify-center overflow-hidden rounded-lg ${
              unit ? 'aspect-[4/3] bg-block-ink' : 'aspect-square border border-line bg-white'
            }`}
          >
            {unit && <PcbLines className="inset-0 h-full w-full text-white/15" />}
            {morphName ? <Morph name={morphName}>{picture}</Morph> : picture}
            <span
              aria-hidden
              className="absolute bottom-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink shadow-float"
            >
              <Maximize2 className="h-4 w-4" />
            </span>
          </button>
        )}
      </div>

      {total > 1 && (
        <div role="tablist" aria-label="Pilih tampilan" onKeyDown={move} className="mt-3 flex gap-2">
          {Array.from({ length: total }, (_, index) => {
            const model = index === images.length;
            const active = index === selected;
            return (
              <button
                key={index}
                ref={(element) => {
                  tabs.current[index] = element;
                }}
                id={`${id}-tab-${index}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`${id}-panel`}
                tabIndex={active ? 0 : -1}
                onClick={() => setSelected(index)}
                className={`kss-focusable flex h-16 items-center gap-2 rounded-md border-2 bg-white p-1 pr-3 text-body-sm font-semibold text-ink transition-colors ${
                  active ? 'border-ink' : 'border-line hover:border-ink/50'
                }`}
              >
                <span className="relative flex h-full w-12 items-center justify-center overflow-hidden rounded-sm bg-paper-deep">
                  {model ? extra!.icon : <MediaImage src={images[index].src} alt="" sizes="48px" className="object-cover" />}
                </span>
                {model ? extra!.label : images.length > 1 ? `Foto ${index + 1}` : 'Foto unit'}
              </button>
            );
          })}
        </div>
      )}

      <Lightbox
        images={images}
        index={zoomed}
        onIndex={setZoomed}
        onClose={() => setZoomed(null)}
        maxWidth={unit ? UNIT_WIDTH : undefined}
      />
    </div>
  );
}
