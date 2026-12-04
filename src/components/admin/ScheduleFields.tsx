'use client';

import React from 'react';
import { scheduleState, type Scheduled } from '@/lib/content/schedule';
import { Field } from './Field';

export function scheduleTag(item: Scheduled, today: string) {
  const state = scheduleState(item, today);
  if (state === 'expired') return { text: 'Kedaluwarsa', tone: 'danger' as const };
  if (state === 'upcoming') return { text: 'Terjadwal', tone: 'warn' as const };
  return undefined;
}

export function ScheduleFields({
  value,
  onChange,
  disabled,
}: {
  value: Scheduled;
  onChange: (patch: Scheduled) => void;
  disabled: boolean;
}) {
  return (
    <details className="rounded-md border border-line" open={Boolean(value.startsAt || value.endsAt)}>
      <summary className="flex min-h-11 cursor-pointer items-center px-3 text-body-sm font-semibold text-ink">Jadwal tayang (opsional)</summary>
      <div className="grid gap-3 px-3 pb-1 sm:grid-cols-2">
        <Field label="Mulai" type="date" value={value.startsAt?.slice(0, 10) ?? ''} disabled={disabled} onChange={(startsAt) => onChange({ startsAt })} />
        <Field
          label="Sampai (ikut dihitung)"
          type="date"
          value={value.endsAt?.slice(0, 10) ?? ''}
          disabled={disabled}
          onChange={(endsAt) => onChange({ endsAt })}
        />
      </div>
    </details>
  );
}
