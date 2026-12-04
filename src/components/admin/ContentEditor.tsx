'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { discardDraftAction, publishAction, rollbackAction, saveDraftAction } from '@/app/admin/konten/actions';
import type { ActionResult, EditableKey, EditorData } from '@/lib/content/editor';
import { CONTENT_SCHEMAS } from '@/lib/content/schemas';
import type { ContentMap } from '@/lib/content/types';
import { PublishBar } from './PublishBar';
import { RevisionList, type RevisionRow } from './RevisionList';
import { StorageOffNotice } from './StorageOffNotice';

/** Pesan galat per isian, kuncinya jalur zod, mis. `0.primary.href`. */
export type Errors = Record<string, string>;

export interface FormProps<V> {
  value: V;
  onChange: (value: V) => void;
  errors: Errors;
  disabled: boolean;
}

interface ContentEditorProps<K extends EditableKey> {
  contentKey: K;
  data: EditorData<K>;
  /** Rute publik untuk "Pratinjau". */
  previewTo: (value: ContentMap[K]) => string;
  /** Rapikan isian kosong menjadi "tidak diisi" sebelum divalidasi. */
  clean: (value: ContentMap[K]) => ContentMap[K];
  /** Ringkasan satu baris untuk riwayat dan konfirmasi terbit. */
  summarize: (value: ContentMap[K]) => string;
  /** Nama item untuk pesan galat, mis. "Slide 2". */
  errorLabel?: (path: string) => string;
  form: (props: FormProps<ContentMap[K]>) => React.ReactNode;
  preview: (value: ContentMap[K]) => React.ReactNode;
}

type Confirm = { kind: 'publish' } | { kind: 'discard' } | { kind: 'restore'; row: RevisionRow };

/** Pola editor bersama: formulir + pratinjau, simpan draf, pratinjau di situs, terbitkan, riwayat. */
export function ContentEditor<K extends EditableKey>(props: ContentEditorProps<K>) {
  const { contentKey, data, clean, summarize } = props;
  const [value, setValue] = useState<ContentMap[K]>(data.value);
  const [saved, setSaved] = useState(() => JSON.stringify(clean(data.value)));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [tab, setTab] = useState<'form' | 'preview'>('form');

  // Pindah ke pratinjau sesudah menyimpan tidak perlu peringatan "belum disimpan".
  const leaving = useRef(false);

  const cleaned = clean(value);
  const dirty = JSON.stringify(cleaned) !== saved;

  const parsed = CONTENT_SCHEMAS[contentKey].safeParse(cleaned);
  const issues = parsed.success ? [] : parsed.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }));
  const errors: Errors = Object.fromEntries(issues.map((issue) => [issue.path, issue.message]));

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      if (!leaving.current) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const change = (next: ContentMap[K]) => {
    setNotice(null);
    setValue(next);
  };

  /** Mengembalikan `true` bila berhasil. */
  async function act<T>(task: () => Promise<ActionResult<T>>, done?: (result: T) => void): Promise<boolean> {
    setBusy(true);
    setNotice(null);
    try {
      const result = await task();
      if (!result.ok) {
        setNotice({ tone: 'error', text: result.error });
        return false;
      }
      setNotice({ tone: 'ok', text: result.message });
      done?.(result);
      return true;
    } catch {
      setNotice({ tone: 'error', text: 'Tidak bisa menghubungi server. Coba lagi.' });
      return false;
    } finally {
      setBusy(false);
    }
  }

  const replace = (next: unknown) => {
    setValue(next as ContentMap[K]);
    setSaved(JSON.stringify(clean(next as ContentMap[K])));
  };

  const save = () => act(() => saveDraftAction(contentKey, cleaned), () => setSaved(JSON.stringify(cleaned)));

  const openPreview = async () => {
    // Pratinjau selalu memperlihatkan isian terakhir.
    if (dirty && !(await save())) return;
    leaving.current = true;
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- Route Handler: butuh muat penuh
    window.location.assign(`/api/admin/preview?to=${encodeURIComponent(props.previewTo(cleaned))}`);
  };

  const confirmed = async () => {
    const pending = confirm;
    setConfirm(null);
    if (pending?.kind === 'publish') {
      await act(() => publishAction(contentKey, cleaned), () => setSaved(JSON.stringify(cleaned)));
    } else if (pending?.kind === 'discard') {
      await act(() => discardDraftAction(contentKey), (result) => replace(result.value));
    } else if (pending?.kind === 'restore') {
      await act(() => rollbackAction(contentKey, pending.row.id), (result) => replace(result.value));
    }
  };

  const revisions: RevisionRow[] = data.revisions.map((row) => ({
    id: row.id,
    version: row.version,
    createdAt: row.createdAt,
    summary: summarize(row.value),
  }));

  return (
    <div>
      {data.reason && <StorageOffNotice reason={data.reason} />}

      <div role="tablist" aria-label="Tampilan editor" className="mb-4 grid grid-cols-2 gap-1 rounded-full bg-paper-deep p-1 lg:hidden">
        {(['form', 'preview'] as const).map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={tab === name}
            onClick={() => setTab(name)}
            className={`h-10 rounded-full text-body-sm font-semibold ${tab === name ? 'bg-ink text-white' : 'text-ink'}`}
          >
            {name === 'form' ? 'Ubah' : 'Lihat contoh'}
          </button>
        ))}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className={`min-w-0 ${tab === 'form' ? '' : 'max-lg:hidden'}`}>
          {props.form({ value, onChange: change, errors, disabled: !data.canEdit || busy })}
        </div>
        <div className={`min-w-0 lg:sticky lg:top-4 ${tab === 'preview' ? '' : 'max-lg:hidden'}`}>{props.preview(value)}</div>
      </div>

      {issues.length > 0 && data.canEdit && (
        <div role="alert" className="mt-4 rounded-md border border-red-700/25 bg-red-50 px-4 py-3 text-body-sm text-red-700">
          <p className="font-semibold">Lengkapi dulu sebelum menyimpan:</p>
          <ul className="mt-1 list-disc pl-5">
            {issues.slice(0, 5).map((issue) => (
              <li key={`${issue.path}-${issue.message}`}>
                {props.errorLabel?.(issue.path)} {issue.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div role="status" aria-live="polite">
        {notice && (
          <p
            className={`mt-4 rounded-md border px-4 py-3 text-body-sm font-semibold ${
              notice.tone === 'ok' ? 'border-emerald-700/25 bg-emerald-50 text-emerald-700' : 'border-red-700/25 bg-red-50 text-red-700'
            }`}
          >
            {notice.text}
          </p>
        )}
      </div>

      <RevisionList
        rows={revisions}
        current={data.status.publishedVersion}
        disabled={!data.canEdit || busy}
        onRestore={(row) => setConfirm({ kind: 'restore', row })}
      />

      <PublishBar
        status={data.status}
        dirty={dirty}
        busy={busy}
        canEdit={data.canEdit}
        invalid={issues.length > 0}
        onSave={save}
        onPreview={openPreview}
        onPublish={() => setConfirm({ kind: 'publish' })}
        onDiscard={() => setConfirm({ kind: 'discard' })}
      />

      <Dialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title={confirm?.kind === 'publish' ? 'Terbitkan ke situs?' : confirm?.kind === 'restore' ? 'Kembalikan versi lama?' : 'Buang draf?'}
      >
        {confirm?.kind === 'publish' && (
          <dl className="space-y-3 text-body-sm">
            <div>
              <dt className="font-semibold text-ink-soft">Sekarang tayang</dt>
              <dd className="text-ink">{summarize(data.published)}</dd>
            </div>
            <div>
              <dt className="font-semibold text-ink-soft">Akan tayang</dt>
              <dd className="font-semibold text-ink">{summarize(cleaned)}</dd>
            </div>
          </dl>
        )}
        {confirm?.kind === 'restore' && (
          <p className="text-body-sm text-ink">
            Versi {confirm.row.version} langsung tayang lagi di situs. Draf yang belum terbit dibuang.
          </p>
        )}
        {confirm?.kind === 'discard' && <p className="text-body-sm text-ink">Formulir kembali ke isi yang sedang tayang.</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setConfirm(null)} className="kss-btn-outline h-11 px-5">
            Batal
          </button>
          <button type="button" onClick={confirmed} className={`h-11 px-5 ${confirm?.kind === 'publish' ? 'kss-btn-primary' : 'kss-btn-dark'}`}>
            {confirm?.kind === 'publish' ? 'Ya, terbitkan' : confirm?.kind === 'restore' ? 'Kembalikan' : 'Buang draf'}
          </button>
        </div>
      </Dialog>
    </div>
  );
}
