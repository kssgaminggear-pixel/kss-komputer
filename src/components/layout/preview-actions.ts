'use server';

import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';

/** Hanya mematikan pratinjau di browser pemanggil, jadi tidak perlu sesi. */
export async function exitPreview() {
  (await draftMode()).disable();
  redirect('/admin/konten');
}
