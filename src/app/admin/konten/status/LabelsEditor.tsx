'use client';

import React from 'react';
import { ContentEditor } from '@/components/admin/ContentEditor';
import { Field } from '@/components/admin/Field';
import { StatusPill } from '@/components/ui/StatusPill';
import { DEFAULT_LABELS } from '@/lib/content/labels';
import type { EditorData } from '@/lib/content/editor';
import { ORDER_STATUS_KEYS, SERVICE_STAGE_KEYS, type SiteLabels } from '@/lib/content/types';

const summarize = (value: SiteLabels) =>
  `${value.orderStatus.awaiting_payment} / ${value.orderStatus.completed} · ${value.serviceStage.received} → ${value.serviceStage.completed}`;

export function LabelsEditor({ data }: { data: EditorData<'site.labels'> }) {
  return (
    <ContentEditor
      contentKey="site.labels"
      data={data}
      clean={(value) => value}
      summarize={summarize}
      previewTo={() => '/cek-pesanan'}
      form={({ value, onChange, errors, disabled }) => (
        <div className="space-y-3">
          <fieldset className="space-y-3 rounded-lg border border-line bg-white p-4" disabled={disabled}>
            <legend className="kss-field-label">Status pesanan</legend>
            {ORDER_STATUS_KEYS.map((key) => (
              <Field
                key={key}
                label={`Bawaan: ${DEFAULT_LABELS.orderStatus[key]}`}
                value={value.orderStatus[key]}
                onChange={(text) => onChange({ ...value, orderStatus: { ...value.orderStatus, [key]: text } })}
                error={errors[`orderStatus.${key}`]}
                max={40}
              />
            ))}
          </fieldset>
          <fieldset className="space-y-3 rounded-lg border border-line bg-white p-4" disabled={disabled}>
            <legend className="kss-field-label">Tahap tracking servis</legend>
            {SERVICE_STAGE_KEYS.map((key) => (
              <Field
                key={key}
                label={`Bawaan: ${DEFAULT_LABELS.serviceStage[key]}`}
                value={value.serviceStage[key]}
                onChange={(text) => onChange({ ...value, serviceStage: { ...value.serviceStage, [key]: text } })}
                error={errors[`serviceStage.${key}`]}
                max={40}
              />
            ))}
          </fieldset>
          <p className="text-body-sm text-ink-soft">Hanya nama yang berubah. Urutan tahap, warna, dan aturan perpindahan status tetap.</p>
        </div>
      )}
      preview={(value) => (
        <div className="space-y-4">
          <section aria-label="Status pesanan" className="rounded-lg border border-line bg-white p-4">
            <h3 className="kss-label text-zinc-500">Pesanan</h3>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {ORDER_STATUS_KEYS.map((key) => (
                <li key={key}>
                  <StatusPill>{value.orderStatus[key] || '—'}</StatusPill>
                </li>
              ))}
            </ul>
          </section>
          <section aria-label="Tahap servis" className="rounded-lg border border-line bg-white p-4">
            <h3 className="kss-label text-zinc-500">Tahap servis</h3>
            <ol className="mt-2 space-y-1.5 text-body-sm text-ink">
              {SERVICE_STAGE_KEYS.filter((key) => key !== 'cancelled').map((key, index) => (
                <li key={key} className="flex items-center gap-2">
                  <span aria-hidden className="kss-num flex h-6 w-6 items-center justify-center rounded-full border border-line text-meta">
                    {index + 1}
                  </span>
                  {value.serviceStage[key] || '—'}
                </li>
              ))}
              <li className="text-ink-soft">Bila batal: {value.serviceStage.cancelled || '—'}</li>
            </ol>
          </section>
        </div>
      )}
    />
  );
}
