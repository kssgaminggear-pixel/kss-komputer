import React from 'react';

/** Kisi 12 kolom di desktop, 2 kolom di tablet, 1 kolom di HP. Rentang diatur tiap anak. */
export function BentoGrid({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <ul className={`kss-bento ${className}`}>{children}</ul>;
}
