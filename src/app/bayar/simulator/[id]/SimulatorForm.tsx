'use client';

import React, { useActionState } from 'react';
import { simulatePaymentAction } from '@/app/akun/pesanan/actions';
import { FormMessage } from '@/components/account/fields';
import type { FormState } from '@/components/account/types';

export function SimulatorForm({ paymentId }: { paymentId: string }) {
  const [state, action, pending] = useActionState(simulatePaymentAction, {} as FormState);
  return (
    <form action={action} className="mt-4 space-y-2">
      <input type="hidden" name="paymentId" value={paymentId} />
      <FormMessage error={state.error} />
      <button type="submit" name="outcome" value="paid" disabled={pending} className="kss-btn-primary h-11 w-full">
        Sukses
      </button>
      <div className="grid grid-cols-2 gap-2">
        <button type="submit" name="outcome" value="failed" disabled={pending} className="kss-btn-outline h-11">
          Gagal
        </button>
        <button type="submit" name="outcome" value="expired" disabled={pending} className="kss-btn-outline h-11">
          Kedaluwarsa
        </button>
      </div>
    </form>
  );
}
