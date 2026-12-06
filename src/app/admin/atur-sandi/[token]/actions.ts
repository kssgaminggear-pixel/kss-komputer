'use server';

import { requestMeta } from '@/app/akun/request';
import { consumeAdminReset } from '@/lib/dal/team';

export interface AdminResetState {
  error?: string;
  done?: boolean;
}

export async function adminResetAction(_state: AdminResetState, form: FormData): Promise<AdminResetState> {
  const { ip } = await requestMeta();
  const result = await consumeAdminReset(
    String(form.get('token') ?? ''),
    String(form.get('password') ?? ''),
    String(form.get('confirm') ?? ''),
    ip
  );
  return result.ok ? { done: true } : { error: result.error };
}