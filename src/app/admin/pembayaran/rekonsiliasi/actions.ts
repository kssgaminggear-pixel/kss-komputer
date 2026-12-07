'use server';

import { refresh } from 'next/cache';
import type { FormState } from '@/components/account/types';
import { runReconciliationAsAdmin } from '@/lib/dal/reconcile';

export async function reconcileAction(): Promise<FormState> {
  const result = await runReconciliationAsAdmin();
  if (!result.ok) return { error: result.error };
  refresh();
  const { checked, synced, expired, errors, ordersExpired } = result.report;
  return {
    done: `Diperiksa ${checked}, diselaraskan ${synced}, kedaluwarsa ${expired}, pesanan kedaluwarsa ${ordersExpired}${errors ? `, galat penyedia ${errors}` : ''}.`,
  };
}
