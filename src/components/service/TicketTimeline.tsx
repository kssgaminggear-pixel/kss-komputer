'use client';

import React from 'react';
import { Check, Circle, X } from 'lucide-react';
import { StatusPill } from '@/components/ui/StatusPill';
import { useLabels } from '@/components/layout/SiteData';
import { SERVICE_CANCELLED_STAGE, SERVICE_STAGES } from '@/lib/constants';
import { stageLabel } from '@/lib/content/labels';

const dateTime = (value: string | Date) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date(value));

export interface TimelineEvent {
  stage: string;
  note: string | null;
  at: string | Date;
}

/** Linimasa tahap tiket servis. Hanya memuat catatan publik; dipakai di Cek pesanan dan akun pelanggan. */
export function TicketTimeline({ stage, events }: { stage: string; events: TimelineEvent[] }) {
  const labels = useLabels();
  const cancelled = stage === SERVICE_CANCELLED_STAGE;
  const currentIndex = (SERVICE_STAGES as readonly string[]).indexOf(stage);
  const lastIndex = SERVICE_STAGES.length - 1;

  return (
    <div className="space-y-5">
      <ol data-timeline aria-label="Tahap servis" className="grid gap-2 sm:grid-cols-7">
        {SERVICE_STAGES.map((item, index) => {
          const done = !cancelled && (index < currentIndex || currentIndex === lastIndex);
          const active = !cancelled && index === currentIndex && currentIndex !== lastIndex;
          return (
            <li
              key={item}
              aria-current={active ? 'step' : undefined}
              data-stage={item}
              data-state={done ? 'done' : active ? 'active' : 'todo'}
              className="flex items-center gap-2 sm:flex-col sm:items-start sm:gap-1.5"
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                  done ? 'border-ink bg-ink text-white' : active ? 'border-orange-700 text-orange-700' : 'border-line text-zinc-400'
                }`}
              >
                {done ? <Check aria-hidden className="h-3.5 w-3.5" /> : <Circle aria-hidden className="h-2 w-2" />}
              </span>
              <span className={`text-meta font-semibold ${done || active ? 'text-ink' : 'text-zinc-500'}`}>
                {stageLabel(labels, item)}
              </span>
            </li>
          );
        })}
      </ol>

      {cancelled && (
        <p className="flex items-center gap-2 text-body-sm font-semibold text-red-700">
          <X aria-hidden className="h-4 w-4" />
          Servis ini dibatalkan.
        </p>
      )}

      <div>
        <h3 className="text-body font-semibold text-ink">Pembaruan</h3>
        <ol className="mt-2 divide-y divide-line">
          {[...events].reverse().map((event, index) => (
            <li key={index} className="py-2.5 text-body-sm">
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill tone={event.stage === SERVICE_CANCELLED_STAGE ? 'danger' : 'neutral'}>
                  {stageLabel(labels, event.stage)}
                </StatusPill>
                <span className="kss-num text-meta text-ink-soft">{dateTime(event.at)}</span>
              </div>
              {event.note && <p className="mt-1 text-ink">{event.note}</p>}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
