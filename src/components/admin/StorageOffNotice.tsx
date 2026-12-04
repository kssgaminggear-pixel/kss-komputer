import React from 'react';
import { Lock } from 'lucide-react';

/** Menjelaskan mengapa editor hanya bisa dibaca. */
export function StorageOffNotice({ reason }: { reason: string }) {
  return (
    <p role="note" data-readonly-notice className="mb-4 flex gap-2.5 rounded-md border border-amber-700/30 bg-amber-50 px-4 py-3 text-body-sm font-semibold text-amber-800">
      <Lock aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
      <span>Baca saja. {reason}</span>
    </p>
  );
}
