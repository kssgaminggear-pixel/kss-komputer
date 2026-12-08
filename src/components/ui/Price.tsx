import React from 'react';
import { formatIDR } from '@/lib/format';

/** Harga gaya marketplace: sans tebal, angka tabular, "Rp" kecil tanpa redup. */
export function Price({ value, className = '' }: { value: number; className?: string }) {
  const digits = formatIDR(value).replace(/^Rp\s*/u, '');
  return (
    <span className={`kss-price inline-flex items-baseline gap-[0.18em] ${className}`}>
      <span className="text-[0.72em] font-semibold">Rp</span>
      <span>{digits}</span>
    </span>
  );
}
