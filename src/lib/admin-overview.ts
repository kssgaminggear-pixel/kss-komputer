// Penentu status untuk halaman ringkasan admin. Murni dan tanpa efek samping agar bisa diuji.

export type Tone = 'ok' | 'warn' | 'danger' | 'neutral';

export interface Status {
  tone: Tone;
  label: string;
  hint: string;
}

/** Sinkron Toko berjalan harian: wajar sampai 36 jam, 72 jam adalah batas banner "data lama" di /toko. */
export function syncStatus(lastSuccessAt: string, now: number): Status & { hours: number } {
  const time = Date.parse(lastSuccessAt);
  if (!Number.isFinite(time)) return { tone: 'danger', label: 'Tidak diketahui', hint: 'Waktu sinkron terakhir tidak terbaca.', hours: NaN };
  const hours = Math.max(0, Math.floor((now - time) / 36e5));
  if (hours <= 36) return { tone: 'ok', label: 'Segar', hint: 'Sinkron harian berjalan normal.', hours };
  if (hours <= 72) return { tone: 'warn', label: 'Perlu dicek', hint: 'Lebih dari 36 jam sejak sinkron terakhir.', hours };
  return { tone: 'danger', label: 'Terlambat', hint: 'Lebih dari 72 jam; halaman Toko sudah menampilkan peringatan data lama.', hours };
}

export interface CsState {
  configured: boolean;
  reachable: boolean;
  answering: boolean;
}

export function csStatus({ configured, reachable, answering }: CsState): Status {
  if (!configured) return { tone: 'neutral', label: 'Belum dikonfigurasi', hint: 'Chat CS mengarahkan pengunjung ke WhatsApp.' };
  if (!reachable) return { tone: 'danger', label: 'Tidak terjangkau', hint: '9Router tidak dapat dihubungi dari situs.' };
  if (!answering) return { tone: 'danger', label: 'Tidak menjawab', hint: '9Router hidup tetapi model CS gagal menjawab.' };
  return { tone: 'ok', label: 'Berfungsi', hint: 'CS AI menjawab pesan uji.' };
}
