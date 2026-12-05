'use client';

import React from 'react';
import { Printer } from 'lucide-react';

/** PDF lewat dialog cetak browser ("Simpan sebagai PDF"). */
export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="kss-btn-primary h-11">
      <Printer aria-hidden className="h-4 w-4" />
      Cetak atau unduh PDF
    </button>
  );
}
