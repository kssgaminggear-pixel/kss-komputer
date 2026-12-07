/**
 * Adaptor pembayaran (docs/PLATFORM_PLAN.md §5.4). Gateway (WP C4) hanya aktif bila env-nya
 * lengkap; tanpa env tidak muncul di checkout dan webhook-nya 404.
 */
import 'server-only';
import { randomUUID } from 'node:crypto';
import { accountsEnabled } from '@/lib/auth/accounts-enabled';
import { getStorageStatus } from '@/lib/data/storage-status';
import type { BankAccount } from '@/lib/content/types';
import type { PaymentMethodId } from '@/lib/orders/types';
import type { Env, GatewayAdapter, GatewayId } from './gateway';
import { midtrans } from './midtrans';
import { xendit } from './xendit';

export type { Env };

export interface PaymentProvider {
  id: PaymentMethodId;
  label: string;
  isEnabled(context: { env: Env; bank: BankAccount | null }): boolean;
  /** Nilai yang disimpan bersama pembayaran saat dibuat. */
  prepare(): { providerRef: string | null; uniqueAmount: boolean };
  /** Hanya untuk gateway: pembuatan transaksi, verifikasi webhook, dan pemetaan status. */
  gateway?: GatewayAdapter;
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

const fromGateway = (adapter: GatewayAdapter, label: string): PaymentProvider => ({
  id: adapter.id,
  label,
  isEnabled: ({ env }) => adapter.isConfigured(env),
  prepare: () => ({ providerRef: null, uniqueAmount: false }),
  gateway: adapter,
});

export const midtransProvider = fromGateway(midtrans, 'Bayar online (QRIS, VA, e-wallet, kartu)');
export const xenditProvider = fromGateway(xendit, 'Bayar online (VA, QRIS, e-wallet) via Xendit');

const GATEWAYS: PaymentProvider[] = [midtransProvider, xenditProvider];

export function getEnabledProviders(bank: BankAccount | null, env: Env = process.env): PaymentProvider[] {
  if (!accountsEnabled(env)) return [];
  return [...GATEWAYS, manual, simulator].filter((provider) => provider.isEnabled({ env, bank }));
}

/** Adaptor gateway untuk webhook/rekonsiliasi; `null` bila id asing atau env belum lengkap. */
export function getGateway(id: string, env: Env = process.env): GatewayAdapter | null {
  if (!accountsEnabled(env)) return null;
  const provider = GATEWAYS.find((item) => item.id === id);
  return provider?.gateway && provider.isEnabled({ env, bank: null }) ? provider.gateway : null;
}

export interface GatewayStatus {
  id: GatewayId;
  name: string;
  state: 'active' | 'partial' | 'missing';
  /** Nama env yang belum terisi; nilai tidak pernah dikembalikan. */
  missing: string[];
  sandbox: boolean;
}

/** Status untuk admin Pengaturan. Hanya nama env, tidak ada nilai kunci. */
export function gatewayStatuses(env: Env = process.env): GatewayStatus[] {
  return GATEWAYS.map(({ gateway }) => {
    const adapter = gateway!;
    const missing = adapter.requiredEnv.filter((name) => !env[name]?.trim());
    const configured = adapter.isConfigured(env);
    return {
      id: adapter.id,
      name: adapter.id === 'midtrans' ? 'Midtrans' : 'Xendit',
      state: configured ? 'active' : missing.length === adapter.requiredEnv.length ? 'missing' : 'partial',
      missing: configured ? [] : missing.length > 0 ? missing : ['MIDTRANS_ENV (sandbox atau production)'],
      sandbox: adapter.id === 'midtrans' && env.MIDTRANS_ENV === 'sandbox',
    };
  });
}

export const cronConfigured = (env: Env = process.env): boolean => Boolean(env.CRON_SECRET?.trim());
