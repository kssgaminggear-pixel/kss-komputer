'use client';

import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  /** `bottom` dipakai oleh Sheet (laci bawah di HP). */
  placement?: 'center' | 'bottom';
  /** Dialog lebar, mis. pemilih media. */
  wide?: boolean;
}

const PLACEMENT = {
  center: 'm-auto w-[min(32rem,calc(100vw-2rem))] rounded-lg',
  bottom: 'mx-auto mb-0 mt-auto w-full max-w-none rounded-t-lg sm:mb-auto sm:max-w-lg sm:rounded-lg',
};

/** Dialog modal bawaan browser: fokus terkunci dan Esc menutup tanpa kode tambahan. */
export function Dialog({ open, onClose, title, children, placement = 'center', wide }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className={`max-h-[85svh] bg-paper p-0 text-ink backdrop:bg-ink/60 ${wide ? 'm-auto w-[min(56rem,calc(100vw-1rem))] max-w-none rounded-lg' : PLACEMENT[placement]}`}
    >
      <div className="p-5">
        <div className="flex items-center justify-between gap-4">
          <h2 id={titleId} className="text-h3">
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="kss-icon-btn h-11 w-11">
            <X aria-hidden className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </dialog>
  );
}
