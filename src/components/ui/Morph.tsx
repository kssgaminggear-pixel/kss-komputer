import React, { ViewTransition } from 'react';

/**
 * Gambar bernama sama di dua halaman dianimasikan sebagai satu benda saat berpindah halaman.
 * Nama harus unik di satu halaman. Browser tanpa dukungan berpindah halaman seperti biasa.
 */
export function Morph({ name, children }: { name?: string; children: React.ReactElement }) {
  if (!name) return children;
  return (
    <ViewTransition name={name} share="morph" default="none">
      {children}
    </ViewTransition>
  );
}