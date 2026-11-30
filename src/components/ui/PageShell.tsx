import React, { ViewTransition } from 'react';

const DEPTH = {
  'nav-forward': 'pg-fwd',
  'nav-back': 'pg-back',
  'nav-tab': 'pg-tab',
  default: 'none',
};

/**
 * Isi halaman bergerak dalam kedalaman saat berpindah lewat tautan bertipe.
 * Dipasang di setiap page.tsx (layout tidak dipasang ulang). Sengaja tanpa name
 * agar tidak dibaca sebagai pasangan morph.
 */
export function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={DEPTH} exit={DEPTH} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
