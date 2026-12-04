import React from 'react';
import { MobileActionBar } from '@/components/ui/MobileActionBar';

/** Bar beli di HP: ringkasan (nama/total) di kiri, aksi di kanan. */
export function StickyBuyBar({
  summary,
  action,
  hideNear,
}: {
  summary: React.ReactNode;
  action: React.ReactNode;
  hideNear?: string;
}) {
  return (
    <MobileActionBar hideNear={hideNear}>
      <div className="min-w-0">{summary}</div>
      <div className="flex shrink-0 gap-2">{action}</div>
    </MobileActionBar>
  );
}
