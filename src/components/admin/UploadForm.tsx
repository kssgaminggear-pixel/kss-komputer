'use client';

import React, { useEffect, useState } from 'react';
import { ImagePlus, Loader2, Upload } from 'lucide-react';
import type { LibraryItem } from '@/lib/media/library';
import { MAX_IMAGE_BYTES, MAX_IMAGE_EDGE } from '@/lib/media/sniff';
import { Field, SelectField } from './Field';

/** Perkecil di browser sebelum unggah; bila gagal, berkas asli dikirim dan server yang menilai. */
async function shrink(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= MAX_IMAGE_BYTES) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.86));
    return blob ?? file;
  } catch {
    return file;
  }
}

export function UploadForm({ onUploaded }: { onUploaded: (item: LibraryItem) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [alt, setAlt] = useState('');
  const [origin, setOrigin] = useState('');
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => () => URL.revokeObjectURL(preview), [preview]);

  const pick = (next?: File) => {
    if (!next) return;
    setError('');
    setFile(next);
    setPreview(URL.createObjectURL(next));
  };

  const upload = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const form = new FormData();
      form.set('file', new File([await shrink(file)], 'unggahan', { type: file.type }));
      form.set('alt', alt);
      form.set('origin', origin);
      const response = await fetch('/api/admin/media', { method: 'POST', body: form });
      const data = (await response.json().catch(() => ({}))) as { item?: LibraryItem; message?: string };
      if (!response.ok || !data.item) {
        setError(data.message ?? 'Unggah gagal. Coba lagi.');
        return;
      }
      setFile(null);
      setPreview('');
      setAlt('');
      setOrigin('');
      onUploaded(data.item);
    } catch {
      setError('Tidak bisa menghubungi server. Coba lagi.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <label
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setOver(false);
          pick(event.dataTransfer.files[0]);
        }}
        className={`flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-md border-2 border-dashed p-4 text-center focus-within:border-ink ${
          over ? 'border-ink bg-paper-deep' : 'border-line bg-white'
        }`}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- pratinjau berkas lokal (blob:), bukan aset situs
          <img src={preview} alt="" className="max-h-44 rounded-sm object-contain" />
        ) : (
          <ImagePlus aria-hidden className="h-6 w-6 text-ink-soft" />
        )}
        <span className="text-body-sm font-semibold text-ink">{file ? file.name : 'Pilih atau seret foto ke sini'}</span>
        <span className="text-meta text-zinc-500">JPEG, PNG, WebP, atau AVIF</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="sr-only"
          onChange={(event) => {
            pick(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
      </label>

      {file && (
        <>
          <Field label="Teks alternatif (isi gambar, dibacakan pembaca layar)" value={alt} onChange={setAlt} max={200} />
          <SelectField
            label="Jenis gambar"
            value={origin}
            onChange={setOrigin}
            options={[
              ['', 'Pilih jenis…'],
              ['photo', 'Foto asli (toko, produk, hasil kerja sendiri)'],
              ['ai', 'Buatan AI (otomatis berlabel Ilustrasi)'],
              ['drawing', 'Gambar atau desain (berlabel Ilustrasi)'],
            ]}
          />
          <button type="button" onClick={upload} disabled={busy || !alt.trim() || !origin} className="kss-btn-dark h-11 w-full disabled:opacity-50">
            {busy ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : <Upload aria-hidden className="h-4 w-4" />}
            {busy ? 'Mengunggah…' : 'Unggah gambar'}
          </button>
        </>
      )}
      {error && (
        <p role="alert" className="text-body-sm font-semibold text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
