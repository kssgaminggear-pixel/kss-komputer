import React from 'react';

/** Kerangka kartu produk saat memuat: foto 1:1, dua baris nama, satu baris harga. Tanpa shimmer gradient. */
export function CardSkeleton() {
  return (
    <li className="min-w-0 overflow-hidden rounded-[0.75rem] border border-line-soft bg-surface" aria-hidden>
      <div className="aspect-square bg-paper-deep motion-safe:animate-pulse" />
      <div className="space-y-1.5 p-3">
        <div className="h-3.5 rounded-sm bg-paper-deep motion-safe:animate-pulse" />
        <div className="h-3.5 w-4/5 rounded-sm bg-paper-deep motion-safe:animate-pulse" />
        <div className="h-4 w-1/2 rounded-sm bg-paper-deep motion-safe:animate-pulse" />
      </div>
    </li>
  );
}

export function CardSkeletonGrid({ count = 12, className = '' }: { count?: number; className?: string }) {
  return (
    <ul className={`grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 lg:gap-4 xl:grid-cols-5 ${className}`}>
      {Array.from({ length: count }, (_, index) => (
        <CardSkeleton key={index} />
      ))}
    </ul>
  );
}
