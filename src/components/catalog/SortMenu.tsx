'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { ArrowUpDown, Check } from 'lucide-react';

export interface SortOption<T extends string> {
  value: T;
  label: string;
}

/**
 * Pilihan urutan gaya marketplace: tombol pil + popover (pengganti `<select>` bawaan).
 * Pola listbox: panah atas/bawah memindah fokus, Enter/Spasi memilih, Esc menutup.
 */
export function SortMenu<T extends string>({
  value,
  options,
  onChange,
  onOpen,
  className = '',
}: {
  value: T;
  options: readonly SortOption<T>[];
  onChange: (value: T) => void;
  onOpen?: () => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const items = useRef<Array<HTMLButtonElement | null>>([]);
  const id = useId();
  const current = options.find((option) => option.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener('pointerdown', onPointer);
    const selected = options.findIndex((option) => option.value === value);
    items.current[Math.max(0, selected)]?.focus();
    return () => window.removeEventListener('pointerdown', onPointer);
  }, [open, options, value]);

  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  const onKey = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const index = items.current.findIndex((item) => item === document.activeElement);
    items.current[(index + step + options.length) % options.length]?.focus();
  };

  return (
    <div ref={root} className={`relative ${className}`}>
      <button
        ref={button}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-label={`Urutkan: ${current.label}`}
        onClick={() => {
          onOpen?.();
          setOpen((state) => !state);
        }}
        className="inline-flex h-12 w-full items-center gap-2 whitespace-nowrap rounded-full border border-line bg-white px-4 text-[13px] font-semibold text-ink transition-colors hover:border-ink"
        data-sort-menu
      >
        <ArrowUpDown aria-hidden className="h-4 w-4 shrink-0 text-ink-soft" />
        <span className="text-zinc-500">Urutkan:</span>
        <span className="truncate">{current.label}</span>
      </button>
      {open && (
        <div
          id={`${id}-list`}
          role="listbox"
          aria-label="Urutkan"
          onKeyDown={onKey}
          className="kss-hinge-down absolute right-0 top-full z-40 mt-2 w-56 rounded-lg border border-line bg-white p-1.5 shadow-float"
        >
          {options.map((option, index) => {
            const active = option.value === value;
            return (
              <button
                key={option.value}
                ref={(element) => {
                  items.current[index] = element;
                }}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(option.value);
                  close();
                }}
                className={`flex min-h-10 w-full items-center justify-between gap-2 rounded-md px-3 text-left text-[13px] ${
                  active ? 'bg-paper-deep font-semibold text-ink' : 'font-medium text-ink hover:bg-paper'
                }`}
              >
                {option.label}
                {active && <Check aria-hidden className="h-4 w-4" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
