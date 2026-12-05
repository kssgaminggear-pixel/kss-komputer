'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { Save } from 'lucide-react';
import type { ActionResult } from '@/lib/content/editor';

/** Status simpan untuk editor katalog (tanpa draf: tersimpan langsung tayang). */
export function useSave() {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult>();
  const save = (task: () => Promise<ActionResult>) => {
    setResult(undefined);
    start(async () => {
      try {
        setResult(await task());
      } catch {
        setResult({ ok: false, error: 'Tidak bisa menghubungi server. Coba lagi.' });
      }
    });
  };
  return { pending, result, save, reset: () => setResult(undefined) };
}

export function SaveBar({
  back,
  issue,
  result,
  disabled,
  onSave,
}: {
  back: string;
  issue?: string;
  result?: ActionResult;
  disabled: boolean;
  onSave: () => void;
}) {
  return (
    <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 -mx-4 mt-5 border-t border-line bg-white px-4 py-2.5 sm:mx-0 sm:rounded-lg sm:border sm:shadow-float lg:bottom-4">
      <p role="status" className={`text-meta font-semibold ${issue || result?.ok === false ? 'text-red-700' : 'text-ink-soft'}`}>
        {issue ?? (result ? (result.ok ? result.message : result.error) : 'Setelah disimpan langsung tayang di situs.')}
      </p>
      <div className="mt-2 flex justify-end gap-2">
        <Link href={back} className="kss-btn-outline h-11 px-5">
          Kembali
        </Link>
        <button type="button" onClick={onSave} disabled={disabled || Boolean(issue)} className="kss-btn-primary h-11 px-6 disabled:opacity-50">
          <Save aria-hidden className="h-4 w-4" />
          Simpan
        </button>
      </div>
    </div>
  );
}
