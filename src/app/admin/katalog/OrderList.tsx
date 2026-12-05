'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { SortableList, move, type SortableRow } from '@/components/admin/SortableList';
import type { ActionResult } from '@/lib/content/editor';

/** Daftar jasa atau paket: pilih untuk diubah, urutan langsung tersimpan. */
export function OrderList({
  label,
  base,
  rows,
  reorder,
  disabled,
}: {
  label: string;
  /** Awalan rute editor. */
  base: string;
  rows: (SortableRow & { slug: string })[];
  reorder: (ids: string[]) => Promise<ActionResult>;
  disabled: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [notice, setNotice] = useState<string>();

  return (
    <div className="max-w-2xl">
      <SortableList
        label={label}
        rows={rows}
        selected={-1}
        disabled={disabled || pending}
        onSelect={(index) => router.push(`${base}/${rows[index].slug}`)}
        onMove={(from, to) => {
          if (to < 0 || to >= rows.length || from === to) return;
          start(async () => {
            const result = await reorder(move(rows, from, to).map((row) => row.id));
            setNotice(result.ok ? result.message : result.error);
          });
        }}
      />
      <p role="status" className="mt-3 text-body-sm font-semibold text-ink">
        {notice}
      </p>
    </div>
  );
}
