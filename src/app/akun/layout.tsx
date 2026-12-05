import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Akun — KSS Komputer',
  robots: { index: false, follow: false },
  // Alamat atur sandi memuat token; jangan ikut terkirim sebagai referrer.
  referrer: 'no-referrer',
};

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return children;
}
