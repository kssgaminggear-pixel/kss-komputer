'use server';

/** Izin diperiksa ulang di DAL pada setiap aksi. */
import { refresh } from 'next/cache';
import type { FormState } from '@/components/account/types';
import type { Result } from '@/lib/dal/customer';
import { createInvoiceLink, issueInvoiceAsAdmin, revokeInvoiceLink, voidInvoiceAsAdmin } from '@/lib/dal/invoices';

export type LinkState = FormState & { token?: string };

const field = (form: FormData, name: string) => String(form.get(name) ?? '');

function done(result: Result, message: string): FormState {
  if (!result.ok) return { error: result.error };
  refresh();
  return { done: message };
}

export async function linkAction(_state: LinkState, form: FormData): Promise<LinkState> {
  const number = field(form, 'number');
  if (field(form, 'intent') === 'revoke') return done(await revokeInvoiceLink(number), 'Tautan dicabut.');
  const result = await createInvoiceLink(number);
  if (!result.ok) return { error: result.error };
  refresh();
  return { token: result.token };
}

export async function voidAction(_state: FormState, form: FormData): Promise<FormState> {
  return done(await voidInvoiceAsAdmin(field(form, 'number'), field(form, 'reason')), 'Invoice dibatalkan.');
}

export async function issueAction(_state: FormState, form: FormData): Promise<FormState> {
  return done(await issueInvoiceAsAdmin(field(form, 'code')), 'Invoice diterbitkan.');
}
