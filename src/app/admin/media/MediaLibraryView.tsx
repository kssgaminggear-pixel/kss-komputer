'use client';

import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Field } from '@/components/admin/Field';
import { MediaGrid } from '@/components/admin/MediaPicker';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { UploadForm } from '@/components/admin/UploadForm';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { MediaImage } from '@/components/ui/MediaImage';
import type { LibraryItem, MediaLibrary } from '@/lib/media/library';
import { removeMediaAction, updateMediaAction } from './actions';

type Source = 'uploads' | 'builtin';
type Kind = 'all' | 'photo' | 'illustration';

export function MediaLibraryView({ library }: { library: MediaLibrary }) {
  const [uploads, setUploads] = useState(library.uploads);
  const [source, setSource] = useState<Source>(library.uploads.length || library.canUpload ? 'uploads' : 'builtin');
  const [kind, setKind] = useState<Kind>('all');
  const [open, setOpen] = useState<LibraryItem | null>(null);
  const [alt, setAlt] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const items = (source === 'uploads' ? uploads : library.builtin).filter((item) => kind === 'all' || item.kind === kind);
  const editable = Boolean(open?.id) && library.canUpload;

  const show = (item: LibraryItem) => {
    setOpen(item);
    setAlt(item.alt);
    setError('');
  };

  const run = async (task: () => Promise<{ ok: boolean; error?: string }>, done: () => void) => {
    setBusy(true);
    try {
      const result = await task();
      if (!result.ok) setError(result.error ?? 'Gagal.');
      else {
        done();
        setOpen(null);
      }
    } catch {
      setError('Tidak bisa menghubungi server. Coba lagi.');
    } finally {
      setBusy(false);
    }
  };

  const chip = (active: boolean) => `kss-chip h-10 ${active ? 'kss-chip-active' : ''}`;

  return (
    <div>
      {!library.canUpload && library.uploadReason && <StorageOffNotice reason={library.uploadReason} />}
      <div className="grid items-start gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
        {library.canUpload && (
          <section aria-label="Unggah gambar" className="rounded-lg border border-line bg-white p-3">
            <UploadForm
              onUploaded={(item) => {
                setUploads((rows) => [item, ...rows]);
                setSource('uploads');
                setKind('all');
              }}
            />
          </section>
        )}
        <section aria-label="Pustaka" className={library.canUpload ? 'min-w-0' : 'min-w-0 lg:col-span-2'}>
          <div className="mb-3 flex flex-wrap gap-2">
            <button type="button" aria-pressed={source === 'uploads'} onClick={() => setSource('uploads')} className={chip(source === 'uploads')}>
              Unggahan ({uploads.length})
            </button>
            <button type="button" aria-pressed={source === 'builtin'} onClick={() => setSource('builtin')} className={chip(source === 'builtin')}>
              Bawaan situs ({library.builtin.length})
            </button>
            <span aria-hidden className="mx-1 w-px self-stretch bg-line max-sm:hidden" />
            {(
              [
                ['all', 'Semua'],
                ['photo', 'Foto'],
                ['illustration', 'Ilustrasi'],
              ] as const
            ).map(([key, text]) => (
              <button key={key} type="button" aria-pressed={kind === key} onClick={() => setKind(key)} className={chip(kind === key)}>
                {text}
              </button>
            ))}
          </div>
          {items.length ? (
            <MediaGrid items={items} onPick={show} />
          ) : (
            <EmptyState title="Belum ada gambar di sini" description="Unggah foto, atau lihat gambar bawaan situs." />
          )}
        </section>
      </div>

      <Dialog open={Boolean(open)} onClose={() => setOpen(null)} title="Detail gambar">
        {open && (
          <div className="space-y-3">
            <span className="relative block aspect-[4/3] overflow-hidden rounded-md bg-paper-deep">
              <MediaImage src={open.url} alt={open.alt} sizes="480px" className="object-contain" />
            </span>
            <p className="kss-num break-all text-meta text-zinc-500">
              {open.width && open.height ? `${open.width} × ${open.height} · ` : ''}
              {open.kind === 'illustration' ? 'Ilustrasi' : 'Foto'}
            </p>
            <Field label="Teks alternatif" value={alt} onChange={setAlt} max={200} disabled={!editable} />
            {error && (
              <p role="alert" className="text-body-sm font-semibold text-red-700">
                {error}
              </p>
            )}
            {editable ? (
              <div className="flex justify-between gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(() => removeMediaAction(open.id!), () => setUploads((rows) => rows.filter((row) => row.id !== open.id)))}
                  className="kss-btn-outline h-11 px-4"
                >
                  <Trash2 aria-hidden className="h-4 w-4" />
                  Hapus
                </button>
                <button
                  type="button"
                  disabled={busy || !alt.trim() || alt === open.alt}
                  onClick={() =>
                    run(() => updateMediaAction(open.id!, alt), () => setUploads((rows) => rows.map((row) => (row.id === open.id ? { ...row, alt } : row))))
                  }
                  className="kss-btn-dark h-11 px-5 disabled:opacity-50"
                >
                  Simpan
                </button>
              </div>
            ) : (
              <p className="text-meta text-ink-soft">Gambar bawaan situs tidak bisa diubah dari sini.</p>
            )}
          </div>
        )}
      </Dialog>
    </div>
  );
}
