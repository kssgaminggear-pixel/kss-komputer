'use client';

import React from 'react';
import { Eye, Save, Upload } from 'lucide-react';
import type { EditorStatus } from '@/lib/content/editor';

export interface PublishBarProps {
  status: EditorStatus;
  dirty: boolean;
  busy: boolean;
  canEdit: boolean;
  invalid: boolean;
  onSave: () => void;
  onPreview: () => void;
  onPublish: () => void;
  onDiscard: () => void;
}

/** Bilah aksi lengket. Terbitkan adalah satu-satunya tombol orange di layar editor. */
export function PublishBar({ status, dirty, busy, canEdit, invalid, onSave, onPreview, onPublish, onDiscard }: PublishBarProps) {
  const state = dirty
    ? 'Belum disimpan'
    : status.hasDraft
      ? `Draf belum terbit · v${status.draftVersion}`
      : status.publishedVersion
        ? `Sudah terbit · v${status.publishedVersion}`
        : 'Isi bawaan situs';
  const off = !canEdit || busy;
  const pending = dirty || status.hasDraft;

  return (
    <div
      data-publish-bar
      className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 -mx-4 mt-5 border-t border-line bg-white px-4 py-2.5 sm:mx-0 sm:rounded-lg sm:border sm:shadow-float lg:bottom-4"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-3 text-meta font-semibold text-ink-soft">
          <span className="flex items-center gap-2">
            <span aria-hidden className={`h-2 w-2 rounded-full ${pending ? 'bg-amber-600' : 'bg-emerald-700'}`} />
            {state}
          </span>
          {status.hasDraft && canEdit && (
            <button type="button" onClick={onDiscard} disabled={busy} className="py-1 underline underline-offset-4">
              Buang draf
            </button>
          )}
        </p>
        <div className="grid grid-cols-3 gap-2 sm:flex">
          <button type="button" onClick={onSave} disabled={off || invalid || !dirty} className="kss-btn-outline h-11 px-3 disabled:opacity-50 sm:px-5">
            <Save aria-hidden className="h-4 w-4 max-sm:hidden" />
            Simpan draf
          </button>
          <button type="button" onClick={onPreview} disabled={off || invalid} className="kss-btn-dark h-11 px-3 disabled:opacity-50 sm:px-5">
            <Eye aria-hidden className="h-4 w-4 max-sm:hidden" />
            Pratinjau
          </button>
          <button type="button" onClick={onPublish} disabled={off || invalid || !pending} className="kss-btn-primary h-11 px-3 disabled:opacity-50 sm:px-6">
            <Upload aria-hidden className="h-4 w-4 max-sm:hidden" />
            Terbitkan
          </button>
        </div>
      </div>
    </div>
  );
}
