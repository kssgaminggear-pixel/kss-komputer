'use server';

/** Server Action bisa dipanggil langsung lewat POST: semua pemeriksaan ada di server. */
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import type { FormState } from '@/components/account/types';
import { accountsEnabled, safeAccountPath } from '@/lib/auth/accounts-enabled';
import { SESSION_COOKIES, SESSION_POLICY, hashToken, sessionCookie } from '@/lib/auth/session';
import {
  authenticateCustomer,
  deleteCustomer,
  endCustomerSession,
  getCustomer,
  registerCustomer,
  requestPasswordReset,
  resetPassword,
  startCustomerSession,
} from '@/lib/dal/customer';
import { emailChannel } from '@/lib/email';
import { linkOrigin, requestMeta } from './request';

const OFF: FormState = { error: 'Akun belum aktif.' };

const field = (form: FormData, name: string): string => {
  const value = form.get(name);
  return typeof value === 'string' ? value : '';
};

async function signIn(userId: string) {
  const store = await cookies();
  const previous = store.get(SESSION_COOKIES.customer)?.value;
  if (previous) await endCustomerSession(previous);
  const { ip, ua } = await requestMeta();
  const { token } = await startCustomerSession(userId, { ipHash: hashToken(ip), ua });
  store.set(sessionCookie('customer', token, SESSION_POLICY.customer.ttlSeconds));
}

export async function registerAction(_state: FormState, form: FormData): Promise<FormState> {
  if (!accountsEnabled()) return OFF;
  const values = { name: field(form, 'name'), phoneWa: field(form, 'phoneWa'), email: field(form, 'email') };
  const result = await registerCustomer(
    { ...values, password: field(form, 'password'), consent: form.get('consent') === 'on' },
    (await requestMeta()).ip
  );
  if (!result.ok) return { error: result.error, values };
  await signIn(result.userId);
  redirect('/akun');
}

export async function loginAction(_state: FormState, form: FormData): Promise<FormState> {
  if (!accountsEnabled()) return OFF;
  const identifier = field(form, 'identifier');
  const result = await authenticateCustomer(identifier, field(form, 'password'), (await requestMeta()).ip);
  if (!result.ok) return { error: result.error, values: { identifier } };
  await signIn(result.userId);
  redirect(safeAccountPath(field(form, 'next')));
}

export async function logoutAction(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIES.customer)?.value;
  if (token && accountsEnabled()) await endCustomerSession(token);
  store.delete(SESSION_COOKIES.customer);
  redirect('/akun/masuk');
}

export async function forgotPasswordAction(_state: FormState, form: FormData): Promise<FormState> {
  if (!accountsEnabled()) return OFF;
  const identifier = field(form, 'identifier');
  const result = await requestPasswordReset(identifier, (await requestMeta()).ip, await linkOrigin());
  if (!result.ok) return { error: result.error, values: { identifier } };
  after(() => result.deliver().catch((error) => console.error('Kirim tautan sandi gagal', error)));
  return {
    done:
      emailChannel() === 'resend'
        ? 'Bila akun itu punya email, tautan atur sandi sudah dikirim (berlaku 30 menit). Tidak menerima? Hubungi admin lewat WhatsApp.'
        : 'Hubungi admin lewat WhatsApp untuk menerima tautan atur sandi.',
  };
}

export async function resetPasswordAction(_state: FormState, form: FormData): Promise<FormState> {
  if (!accountsEnabled()) return OFF;
  const password = field(form, 'password');
  if (password !== field(form, 'confirm')) return { error: 'Ulangan sandi belum sama.' };
  const result = await resetPassword(field(form, 'token'), password, (await requestMeta()).ip);
  if (!result.ok) return { error: result.error };
  // Semua sesi akun itu dicabut saat sandi diganti, jadi cookie di peramban ini dibuang.
  (await cookies()).delete(SESSION_COOKIES.customer);
  redirect('/akun/masuk?sandi=baru');
}

export async function deleteAccountAction(_state: FormState, form: FormData): Promise<FormState> {
  const customer = await getCustomer();
  if (!customer) return { error: 'Sesi habis. Masuk lagi.' };
  if (form.get('confirm') !== 'on') return { error: 'Centang konfirmasi penghapusan.' };
  const result = await deleteCustomer(customer.id, field(form, 'password'));
  if (!result.ok) return { error: result.error };
  (await cookies()).delete(SESSION_COOKIES.customer);
  redirect('/akun/masuk?akun=dihapus');
}
