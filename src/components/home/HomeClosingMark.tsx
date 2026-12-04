'use client';

import { useEffect } from 'react';

/**
 * Menandai bahwa penutup Beranda sedang tampil agar ajakan di footer disembunyikan.
 * Efek dibersihkan juga saat halaman disembunyikan (Cache Components), jadi penanda tidak bocor.
 */
export function HomeClosingMark() {
  useEffect(() => {
    document.body.setAttribute('data-home-closing', '');
    return () => document.body.removeAttribute('data-home-closing');
  }, []);
  return null;
}
