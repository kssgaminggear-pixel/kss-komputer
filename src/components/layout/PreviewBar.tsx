import React from 'react';
import { draftMode } from 'next/headers';
import { exitPreview } from './preview-actions';

/** Pita tipis saat melihat draf; pengunjung biasa tidak pernah melihatnya. */
export async function PreviewBar() {
  const { isEnabled } = await draftMode();
  if (!isEnabled) return null;
  return (
    <aside
      role="status"
      data-preview-bar
      className="sticky top-0 z-[70] flex min-h-11 items-center justify-center gap-3 bg-ink px-4 text-body-sm font-semibold text-white"
    >
      <span>Pratinjau draf · hanya Anda yang melihat</span>
      <form action={exitPreview}>
        <button type="submit" className="inline-flex h-8 items-center rounded-full border border-white/50 px-3 hover:border-white">
          Keluar
        </button>
      </form>
    </aside>
  );
}
