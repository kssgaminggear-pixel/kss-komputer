/**
 * Adaptor pembayaran (docs/PLATFORM_PLAN.md §5.4). Gateway sungguhan (WP C4) tinggal
 * menambah satu adaptor ke daftar ini.
 */
import 'server-only';
import { randomUUID } from 'node:crypto';
import { accountsEnabled } from '@/lib/auth/accounts-enabled';
import { getStorageStatus } from '@/lib/data/storage-status';
import type { BankAccount } from '@/lib/content/types';
import type { PaymentMethodId } from '@/lib/orders/types';

type Env = Record<string, string | undefined>;

export interface PaymentProvider {
  id: PaymentMethodId;
  label: string;
  isEnabled(context: { env: Env; bank: BankAccount | null }): boolean;
  /** Nilai yang disimpan bersama pembayaran saat dibuat. */
  prepare(): { providerRef: string | null; uniqueAmount: boolean };
}

/** Hanya dev, tes, dan preview demo. Tidak pernah di produksi. */
export const simulator: PaymentProvider = {
  id: 'simulator',
  label: 'Simulator (uji coba)',
  isEnabled: ({ env }) => {
    if (env.VERCEL_ENV === 'production') return false;
    return env.NODE_ENV !== 'production' || getStorageStatus(env).mode === 'demo';
  },
  prepare: () => ({ providerRef: `SIM-${randomUUID()}`, uniqueAmount: false }),
};

export const manual: PaymentProvider = {
  id: 'manual',
  label: 'Transfer bank',
  isEnabled: ({ bank }) => bank !== null,
  prepare: () => ({ providerRef: null, uniqueAmount: true }),
};

export function getEnabledProviders(bank: BankAccount | null, env: Env = process.env): PaymentProvider[] {
  if (!accountsEnabled(env)) return [];
  return [manual, simulator].filter((provider) => provider.isEnabled({ env, bank }));
}
