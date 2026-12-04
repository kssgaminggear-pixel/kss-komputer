import React from 'react';

export type StatusTone = 'neutral' | 'accent' | 'ok' | 'warn' | 'danger' | 'ink';

/** Label status; pemetaan status domain ke nada dilakukan pemanggil. */
export function StatusPill({ tone = 'neutral', children }: { tone?: StatusTone; children: React.ReactNode }) {
  return <span className={`kss-tag kss-tag-${tone}`}>{children}</span>;
}
