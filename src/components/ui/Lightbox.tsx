'use client';

import React, { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { MediaImage } from '@/components/ui/MediaImage';

export interface LightboxImage {
  src?: string;
  alt: string;
}

/** Foto diperbesar dalam dialog modal bawaan: Esc menutup, panah kiri/kanan berpindah foto. */
export function Lightbox({
  images,
  index,
  onIndex,
  onClose,
  maxWidth,
}: {
  images: LightboxImage[];
  /** `null` berarti tertutup. */
  index: number | null;
  onIndex: (index: number) => void;
  onClose: () => void;
  /** Lebar asli foto kecil agar tidak diperbesar sampai buram. */
  maxWidth?: number;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const open = index !== null;

  useEffect(() => {
    const element = ref.current;
    if (!element || !open) return;
    if (!element.open) element.showModal();
    return () => element.close();
  }, [open]);

  const image = index === null ? undefined : images[index];
  const many = images.length > 1;
  const go = (step: number) => index !== null && onIndex((index + step + images.length) % images.length);

  return (
    <dialog
      ref={ref}
      aria-label="Foto diperbesar"
      onClose={() => open && onClose()}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      onKeyDown={(event) => {
        if (!many) return;
        if (event.key === 'ArrowLeft') go(-1);
        if (event.key === 'ArrowRight') go(1);
      }}
      className="m-auto max-h-[94svh] w-[min(56rem,calc(100vw-1.5rem))] max-w-none rounded-lg bg-block-ink p-3 text-white backdrop:bg-ink/85"
    >
      {image && (
        <>
          <div className="flex justify-end">
            <button type="button" onClick={onClose} aria-label="Tutup foto" className="kss-btn-outline-dark h-11 w-11 px-0">
              <X aria-hidden className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2 flex justify-center">
            <div
              className={`relative w-full overflow-hidden rounded-md ${maxWidth ? 'aspect-[4/5]' : 'aspect-square max-w-[min(100%,74svh)] bg-white'}`}
              style={maxWidth ? { maxWidth } : undefined}
            >
              <MediaImage
                src={image.src}
                alt={image.alt}
                sizes={maxWidth ? `${maxWidth}px` : '(min-width: 900px) 870px, 100vw'}
                className="object-contain"
                fallbackLabel="Foto belum tersedia"
              />
            </div>
          </div>
          {many && (
            <div className="mt-3 flex items-center justify-center gap-3">
              <button type="button" onClick={() => go(-1)} aria-label="Foto sebelumnya" className="kss-btn-outline-dark h-11 w-11 px-0">
                <ChevronLeft aria-hidden className="h-4 w-4" />
              </button>
              <span className="kss-num text-meta">
                {index! + 1} / {images.length}
              </span>
              <button type="button" onClick={() => go(1)} aria-label="Foto berikutnya" className="kss-btn-outline-dark h-11 w-11 px-0">
                <ChevronRight aria-hidden className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}
    </dialog>
  );
}
