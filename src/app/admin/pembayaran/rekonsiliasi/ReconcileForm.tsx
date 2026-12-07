'use client';

import React, { useActionState } from 'react';
import { FormMessage, SubmitButton } from '@/components/account/fields';
import type { FormState } from '@/components/account/types';
import { reconcileAction } from './actions';

export function ReconcileForm() {
  const [state, action, pending] = useActionState(reconcileAction, {} as FormState);
  return (
    <form action={action} className="space-y-2">
      <FormMessage error={state.error} done={state.done} />
      <SubmitButton pending={pending} className="kss-btn-dark h-10">
        Jalankan rekonsiliasi
      </SubmitButton>
    </form>
  );
}
