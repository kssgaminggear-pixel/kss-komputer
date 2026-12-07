'use client';

import React, { useActionState, useId, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import { Field, FormMessage } from '@/components/account/fields';
import type { FormState } from '@/components/account/types';
import { Price } from '@/components/ui/Price';
import type { QuoteFormOptions } from '@/lib/dal/quotes';
import { parseRupiah, type RawQuoteItem } from '@/lib/quotes/form';
import { createQuoteAction, quoteAction } from './actions';

type RowType = RawQuoteItem['type'];

interface Row {
  key: number;
  type: RowType;
  /** Teks pilihan katalog (nama), dipetakan ke ID saat kirim. */
  pick: string;
  qty: string;
  name: string;
  price: string;
  components: string;
}

const TYPE_LABEL: Record<RowType, string> = {
  paket: 'Paket PC',
  produk: 'Produk Toko',
  jasa: 'Jasa',
  custom: 'Rakitan custom',
  lain: 'Biaya lain',
};

const blank = (key: number, type: RowType = 'paket'): Row => ({ key, type, pick: '', qty: '1', name: '', price: '', components: '' });

type Catalog = Record<'paket' | 'produk' | 'jasa', { id: string; name: string; priceIdr: number }[]>;

function lineTotal(row: Row, catalog: Catalog): number | null {
  const qty = Number(row.qty) || 0;
  if (row.type === 'custom') return parseRupiah(row.price);
  if (row.type === 'lain') {
    const price = parseRupiah(row.price);
    return price === null ? null : price * qty;
  }
  const found = catalog[row.type].find((item) => item.name === row.pick);
  return found ? found.priceIdr * qty : null;
}

export function NewQuoteForm({ options }: { options: QuoteFormOptions }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [rows, setRows] = useState<Row[]>([blank(1)]);
  const [next, setNext] = useState(2);
  const listId = useId();
  const catalog: Catalog = { paket: options.packages, produk: options.products, jasa: options.services };

  const patch = (key: number, change: Partial<Row>) => setRows((list) => list.map((row) => (row.key === key ? { ...row, ...change } : row)));
  const total = rows.reduce((sum, row) => sum + (lineTotal(row, catalog) ?? 0), 0);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const items: RawQuoteItem[] = [];
    for (const [index, row] of rows.entries()) {
      const qty = Math.trunc(Number(row.qty));
      if (row.type === 'custom') {
        items.push({ type: 'custom', name: row.name, price: row.price, components: row.components.split('\n') });
      } else if (row.type === 'lain') {
        items.push({ type: 'lain', name: row.name, price: row.price, qty });
      } else {
        const found = catalog[row.type].find((item) => item.name === row.pick);
        if (!found) return setError(`Baris ${index + 1}: pilih barang dari daftar.`);
        items.push({ type: row.type, id: found.id, qty });
      }
    }
    setError(undefined);
    start(async () => {
      const result = await createQuoteAction({
        customerName: String(form.get('customerName') ?? ''),
        phoneWa: String(form.get('phoneWa') ?? ''),
        linkAccount: form.get('linkAccount') === 'on',
        validDays: Number(form.get('validDays')),
        notes: String(form.get('notes') ?? ''),
        items,
      });
      if (result.error) setError(result.error);
      else router.push(`/admin/penawaran/${result.code}`);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5" data-quote-form>
      <section aria-label="Pelanggan" className="grid gap-3 rounded-lg border border-line bg-white p-4 sm:grid-cols-2">
        <Field label="Nama pelanggan" name="customerName" required maxLength={80} />
        <Field label="Nomor WhatsApp" name="phoneWa" type="tel" inputMode="tel" placeholder="0812xxxxxxxx" hint="Untuk kirim tautan lewat WhatsApp. Disimpan terenkripsi." />
        <Field label="Berlaku (hari)" name="validDays" type="number" min={1} max={60} defaultValue={7} required />
        <Field label="Catatan untuk pelanggan (opsional)" name="notes" maxLength={500} />
        {options.canLink && (
          <label className="flex items-start gap-2 text-body-sm text-ink sm:col-span-2">
            <input type="checkbox" name="linkAccount" className="mt-1" />
            <span>Tautkan ke akun pelanggan dengan nomor ini, bila ada. Hanya akun itu yang bisa menyetujui.</span>
          </label>
        )}
      </section>

      <section aria-label="Isi penawaran" className="space-y-3">
        <datalist id={`${listId}-paket`}>{options.packages.map((item) => <option key={item.id} value={item.name} />)}</datalist>
        <datalist id={`${listId}-produk`}>{options.products.map((item) => <option key={item.id} value={item.name} />)}</datalist>
        <datalist id={`${listId}-jasa`}>{options.services.map((item) => <option key={item.id} value={item.name} />)}</datalist>

        {rows.map((row, index) => {
          const subtotal = lineTotal(row, catalog);
          return (
            <fieldset key={row.key} data-quote-row className="space-y-3 rounded-lg border border-line bg-white p-4">
              <legend className="sr-only">Baris {index + 1}</legend>
              <div className="grid gap-3 sm:grid-cols-[180px_minmax(0,1fr)_88px]">
                <div>
                  <label htmlFor={`type-${row.key}`} className="kss-field-label block">Jenis</label>
                  <select
                    id={`type-${row.key}`}
                    value={row.type}
                    onChange={(event) => patch(row.key, { type: event.target.value as RowType, pick: '' })}
                    className="kss-input h-11 w-full"
                  >
                    {(Object.keys(TYPE_LABEL) as RowType[]).map((type) => (
                      <option key={type} value={type}>{TYPE_LABEL[type]}</option>
                    ))}
                  </select>
                </div>
                {row.type === 'custom' || row.type === 'lain' ? (
                  <div>
                    <label htmlFor={`name-${row.key}`} className="kss-field-label block">
                      {row.type === 'custom' ? 'Nama rakitan' : 'Keterangan biaya'}
                    </label>
                    <input id={`name-${row.key}`} value={row.name} maxLength={160} onChange={(event) => patch(row.key, { name: event.target.value })} className="kss-input h-11 w-full" />
                  </div>
                ) : (
                  <div>
                    <label htmlFor={`pick-${row.key}`} className="kss-field-label block">Pilih dari katalog</label>
                    <input
                      id={`pick-${row.key}`}
                      list={`${listId}-${row.type}`}
                      value={row.pick}
                      onChange={(event) => patch(row.key, { pick: event.target.value })}
                      placeholder="Ketik untuk mencari"
                      className="kss-input h-11 w-full"
                    />
                  </div>
                )}
                {row.type !== 'custom' && (
                  <div>
                    <label htmlFor={`qty-${row.key}`} className="kss-field-label block">Jumlah</label>
                    <input id={`qty-${row.key}`} type="number" min={1} max={99} value={row.qty} onChange={(event) => patch(row.key, { qty: event.target.value })} className="kss-input h-11 w-full" />
                  </div>
                )}
              </div>

              {(row.type === 'custom' || row.type === 'lain') && (
                <div className="max-w-xs">
                  <label htmlFor={`price-${row.key}`} className="kss-field-label block">
                    {row.type === 'custom' ? 'Total rakitan (rupiah)' : 'Harga satuan (rupiah)'}
                  </label>
                  <input id={`price-${row.key}`} inputMode="numeric" value={row.price} onChange={(event) => patch(row.key, { price: event.target.value })} className="kss-input kss-num h-11 w-full" />
                </div>
              )}

              {row.type === 'custom' && (
                <div>
                  <label htmlFor={`parts-${row.key}`} className="kss-field-label block">Daftar komponen (satu per baris)</label>
                  <textarea
                    id={`parts-${row.key}`}
                    rows={5}
                    value={row.components}
                    onChange={(event) => patch(row.key, { components: event.target.value })}
                    placeholder={'Ryzen 5 7600\nRAM 16GB DDR5\nSSD 1TB NVMe'}
                    className="kss-input h-auto w-full py-2"
                  />
                  <p className="mt-1 text-meta text-ink-soft">Tanpa harga. Harga komponen satuan tidak boleh muncul di penawaran.</p>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 text-body-sm">
                <span className="text-ink-soft">{subtotal !== null ? <>Subtotal <Price value={subtotal} className="text-ink" /></> : 'Subtotal belum lengkap'}</span>
                {rows.length > 1 && (
                  <button type="button" onClick={() => setRows((list) => list.filter((entry) => entry.key !== row.key))} className="kss-btn-outline h-9 px-3" aria-label={`Hapus baris ${index + 1}`}>
                    <Trash2 aria-hidden className="h-4 w-4" />
                    Hapus
                  </button>
                )}
              </div>
            </fieldset>
          );
        })}

        <button
          type="button"
          disabled={rows.length >= 20}
          onClick={() => {
            setRows((list) => [...list, blank(next)]);
            setNext(next + 1);
          }}
          className="kss-btn-outline h-10"
        >
          <Plus aria-hidden className="h-4 w-4" />
          Tambah baris
        </button>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white p-4">
        <p className="text-body-sm text-ink-soft">
          Total <Price value={total} className="text-title text-ink" />
        </p>
        <button type="submit" disabled={pending} className="kss-btn-primary h-11">
          Simpan sebagai draf
        </button>
      </div>
      <FormMessage error={error} />
    </form>
  );
}

const EMPTY: FormState = {};

/** `intent` dikirim lewat tombol; kode ikut sebagai field tersembunyi. */
export function QuoteActions({ code, canSend, canCancel }: { code: string; canSend: boolean; canCancel: boolean }) {
  const [state, action, pending] = useActionState(quoteAction, EMPTY);
  // Penawaran yang sudah dicabut tidak punya tindakan lagi; hanya pesan hasilnya yang tersisa.
  if (!canSend && !canCancel && !state.done && !state.error) return <p className="text-body-sm text-ink-soft">Tautan sudah dicabut.</p>;
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="code" value={code} />
      <FormMessage error={state.error} done={state.done} />
      <div className="flex flex-wrap gap-2">
        {canSend && (
          <button type="submit" name="intent" value="send" disabled={pending} className="kss-btn-dark h-10">
            Tandai terkirim
          </button>
        )}
        {canCancel && (
          <button type="submit" name="intent" value="cancel" disabled={pending} className="kss-btn-outline h-10">
            Cabut tautan
          </button>
        )}
      </div>
    </form>
  );
}
