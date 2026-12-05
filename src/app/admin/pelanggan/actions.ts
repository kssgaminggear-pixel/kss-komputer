'use server';

import { linkOrigin } from '@/app/akun/request';
import { accountsEnabled } from '@/lib/auth/accounts-enabled';
import { createCustomerResetLink } from '@/lib/dal/customer';
import type { ResetLinkState } from './ResetLinkForm';

/** Izin diperiksa ulang di DAL. */
export async function createResetLinkAction(_state: ResetLinkState, form: FormData): Promise<ResetLinkState> {
  if (!accountsEnabled()) return { error: 'Akun pelanggan belum aktif.' };
  const result = await createCustomerResetLink(String(form.get('identifier') ?? ''), await linkOrigin());
  if (!result.ok) return { error: result.error };
  const text = `Halo ${result.name}, ini tautan untuk membuat sandi baru akun KSS Komputer (berlaku 24 jam, sekali pakai): ${result.link}`;
  return {
    name: result.name,
    link: result.link,
    waUrl: result.phoneWa ? `https://wa.me/${result.phoneWa}?text=${encodeURIComponent(text)}` : undefined,
  };
}
