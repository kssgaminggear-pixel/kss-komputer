import React from 'react';

/** Motif jalur PCB 1px. Hiasan saja; warna dan opasitas diatur lewat className induk. */
export function PcbLines({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 400 240"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      className={`pointer-events-none absolute ${className}`}
    >
      <g vectorEffect="non-scaling-stroke">
        <path d="M0 40h90l30 30h110l24-24h146M0 56h82l30 30h124l24-24h140M0 72h74l30 30h60v50l28 28h208" />
        <path d="M400 110H300l-30 30h-50v62l-22 22H80M400 126h-94l-30 30h-40v52l-32 32" />
        <path d="M130 0v34l18 18M170 0v22l30 30M260 240v-40l20-20h120" />
      </g>
      {[
        [90, 40], [230, 70], [164, 102], [300, 110], [220, 140], [148, 52], [200, 52], [80, 224],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="3.5" />
      ))}
    </svg>
  );
}
