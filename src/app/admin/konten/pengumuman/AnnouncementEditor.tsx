'use client';

import React from 'react';
import { X } from 'lucide-react';
import { ContentEditor } from '@/components/admin/ContentEditor';
import { DevicePreview } from '@/components/admin/DevicePreview';
import { Field } from '@/components/admin/Field';
import type { EditorData } from '@/lib/content/editor';
import type { Announcement } from '@/lib/content/types';

const clean = (value: Announcement): Announcement => ({ ...value, href: value.href?.trim() ? value.href : undefined });
const summarize = (value: Announcement) => (value.enabled ? `Tampil: ${value.text}` : 'Pengumuman mati');

export function AnnouncementEditor({ data }: { data: EditorData<'site.announcement'> }) {
  return (
    <ContentEditor
      contentKey="site.announcement"
      data={data}
      clean={clean}
      summarize={summarize}
      previewTo={() => '/'}
      form={({ value, onChange, errors, disabled }) => (
        <fieldset className="space-y-3 rounded-lg border border-line bg-white p-4" disabled={disabled}>
          <legend className="sr-only">Isi pengumuman</legend>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-body font-semibold text-ink">
            <input
              type="checkbox"
              checked={value.enabled}
              onChange={(event) => onChange({ ...value, enabled: event.target.checked })}
              className="h-5 w-5 accent-ink"
            />
            Tampilkan pengumuman di atas situs
          </label>
          <Field label="Teks pengumuman" value={value.text} onChange={(text) => onChange({ ...value, text })} error={errors.text ?? errors['']} max={140} />
          <Field label="Tautan (opsional)" value={value.href ?? ''} onChange={(href) => onChange({ ...value, href })} error={errors.href} hint="Contoh: /paket-rakitan" />
        </fieldset>
      )}
      preview={(value) => (
        <DevicePreview>
          {() => (
            <div className="overflow-hidden rounded-md border border-line bg-paper">
              {value.enabled ? (
                <div className="flex min-h-9 items-center bg-ink px-3 text-body-sm font-semibold text-white">
                  <span className="min-w-0 flex-1 break-words py-1.5 text-center">{value.text || 'Teks pengumuman'}</span>
                  <X aria-hidden className="h-4 w-4 shrink-0" />
                </div>
              ) : (
                <p className="px-3 py-2 text-center text-meta text-ink-soft">Pengumuman mati: tidak ada pita di situs.</p>
              )}
              <div aria-hidden className="space-y-2 p-3">
                <div className="h-6 w-24 rounded-full bg-paper-deep" />
                <div className="h-24 rounded-md bg-paper-deep" />
              </div>
            </div>
          )}
        </DevicePreview>
      )}
    />
  );
}
