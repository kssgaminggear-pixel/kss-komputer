/**
 * Pemilihan mode penyimpanan. Murni (hanya membaca objek env) supaya bisa dipakai
 * Proxy, skrip Node, dan tes tanpa memuat driver database.
 */
export type StorageMode = 'postgres' | 'local' | 'demo' | 'off';

export interface StorageStatus {
  mode: StorageMode;
  writable: boolean;
  reason?: string;
}

type Env = Record<string, string | undefined>;

export function getStorageStatus(env: Env = process.env): StorageStatus {
  if (env.DATABASE_URL) return { mode: 'postgres', writable: true };
  if (env.STORAGE_MODE === 'demo' && env.VERCEL_ENV === 'preview') {
    return { mode: 'demo', writable: true, reason: 'Mode demo, perubahan bisa hilang.' };
  }
  if (env.NODE_ENV !== 'production') return { mode: 'local', writable: true };
  return { mode: 'off', writable: false, reason: 'Penyimpanan belum aktif.' };
}

/** Data contoh disaring di produksi; preview dan dev boleh menampilkannya. */
export function hidesSampleData(env: Env = process.env): boolean {
  if (env.VERCEL_ENV === 'production') return true;
  return env.NODE_ENV === 'production' && env.VERCEL_ENV !== 'preview';
}

/** Alasan seed ditolak, atau `null` bila boleh jalan. */
export function seedRefusal(env: Env, allowSample: boolean): string | null {
  if (env.VERCEL_ENV === 'production') return 'Seed data contoh ditolak di produksi.';
  if (env.NODE_ENV === 'production') return 'Seed data contoh ditolak saat NODE_ENV=production.';
  if (env.DATABASE_URL && !allowSample) {
    return 'DATABASE_URL terisi. Tambahkan --allow-sample bila benar ingin mengisi data contoh ke database itu.';
  }
  return null;
}
