import React from 'react';
import { Download } from 'lucide-react';
import { DeleteAccountForm } from '@/components/account/DeleteAccountForm';
import { getMyProfile } from '@/lib/dal/customer';
import { AccountPage } from '../_components/AccountPage';
import { AccountTabs } from '../_components/AccountTabs';

async function Profile() {
  const user = await getMyProfile('/akun/profil');
  const rows = [
    ['Nama', user.name],
    ['Nomor WhatsApp', user.phoneWa ?? '-'],
    ['Email', user.email ?? '-'],
  ];
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-4 font-display text-h2 font-extrabold tracking-tight text-ink">Profil dan data</h1>
      <AccountTabs current="/akun/profil" />
      <dl className="divide-y divide-line rounded-lg border border-line bg-white">
        {rows.map(([label, value]) => (
          <div key={label} className="flex flex-wrap justify-between gap-2 p-4 text-body-sm">
            <dt className="text-ink-soft">{label}</dt>
            <dd className="break-all font-semibold text-ink">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-4 rounded-lg border border-line bg-white p-4">
        <h2 className="text-title text-ink">Unduh data saya</h2>
        <p className="mt-1 text-body-sm text-ink-soft">Profil, pesanan, dan servis dalam satu berkas JSON.</p>
        {/* Unduhan berkas, bukan navigasi halaman: sengaja <a>, bukan Link. */}
        <a href="/akun/profil/unduh" download className="kss-btn-primary mt-3">
          <Download aria-hidden className="h-4 w-4" />
          Unduh data
        </a>
      </section>

      <details className="mt-4 rounded-lg border border-line bg-white p-4">
        <summary className="cursor-pointer text-title text-ink">Hapus akun</summary>
        <p className="mt-2 text-body-sm text-ink-soft">
          Nama, nomor, email, sandi, dan alamat dihapus dari akun. Catatan pesanan dan servis tetap tersimpan di toko.
        </p>
        <DeleteAccountForm />
      </details>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <AccountPage>
      <Profile />
    </AccountPage>
  );
}
