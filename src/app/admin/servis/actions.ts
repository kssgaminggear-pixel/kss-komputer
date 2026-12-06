'use server';

/** Izin diperiksa ulang di DAL pada setiap aksi. */
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import type { FormState } from '@/components/account/types';
import { addTicketNoteAsAdmin, advanceTicketAsAdmin, createTicketAsAdmin } from '@/lib/dal/tickets';

const field = (form: FormData, name: string) => String(form.get(name) ?? '');

export async function createTicketAction(_state: FormState, form: FormData): Promise<FormState> {
  const values = { name: field(form, 'name'), phoneWa: field(form, 'phoneWa'), device: field(form, 'device'), complaint: field(form, 'complaint'), estimate: field(form, 'estimate') };
  const result = await createTicketAsAdmin({ ...values, linkAccount: form.get('linkAccount') === 'on' });
  if (!result.ok) return { error: result.error, values };
  redirect(`/admin/servis/${result.data.code}`);
}

export async function ticketAction(_state: FormState, form: FormData): Promise<FormState> {
  const code = field(form, 'code');
  const note = { public: field(form, 'notePublic'), internal: field(form, 'noteInternal') };
  const result =
    field(form, 'intent') === 'advance'
      ? await advanceTicketAsAdmin(code, field(form, 'stage'), note)
      : await addTicketNoteAsAdmin(code, note);
  if (!result.ok) return { error: result.error };
  refresh();
  return { done: field(form, 'intent') === 'advance' ? 'Tahap diperbarui.' : 'Catatan disimpan.' };
}
