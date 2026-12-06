'use server';

import { refresh } from 'next/cache';
import { confirmTotpEnrollment, disableOwnTotp, regenerateBackupCodes, revokeOwnSessions } from '@/lib/dal/team';

export interface SecurityState {
  error?: string;
  done?: string;
  /** Kode cadangan; hanya ditampilkan sekali. */
  backupCodes?: string[];
}

const read = (form: FormData, name: string) => String(form.get(name) ?? '').trim();

/** Sesi dan izin diperiksa ulang di DAL; aksi ini tetap terbuka sebelum 2FA aktif. */
export async function securityAction(_state: SecurityState, form: FormData): Promise<SecurityState> {
  switch (read(form, 'intent')) {
    case 'enable': {
      const result = await confirmTotpEnrollment(read(form, 'blob'), read(form, 'code'));
      if (!result.ok) return { error: result.error };
      refresh();
      return { done: '2FA aktif. Simpan kode cadangan ini sekarang; tidak akan ditampilkan lagi.', backupCodes: result.backupCodes };
    }
    case 'regenerate': {
      const result = await regenerateBackupCodes(read(form, 'code'));
      if (!result.ok) return { error: result.error };
      refresh();
      return { done: 'Kode cadangan baru dibuat. Kode lama tidak berlaku lagi.', backupCodes: result.backupCodes };
    }
    case 'disable': {
      const result = await disableOwnTotp(read(form, 'code'));
      if (!result.ok) return { error: result.error };
      refresh();
      return { done: '2FA dimatikan dan semua sesi dicabut.' };
    }
    case 'sessions': {
      const result = await revokeOwnSessions();
      return result.ok ? { done: 'Semua sesi dicabut. Anda perlu masuk lagi.' } : { error: result.error };
    }
    default:
      return { error: 'Aksi tidak dikenal.' };
  }
}