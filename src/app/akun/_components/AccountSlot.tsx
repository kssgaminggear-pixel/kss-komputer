import React from 'react';
import Link from 'next/link';
import { unstable_rethrow } from 'next/navigation';
import { User } from 'lucide-react';
import { getCustomer } from '@/lib/dal/customer';

/** Tombol akun di kepala situs (md ke atas; di HP lewat menu "Lainnya"). */
export async function AccountSlot() {
  // Gangguan database tidak boleh merusak halaman publik; tombol jatuh ke "Masuk".
  const customer = await getCustomer().catch((error) => {
    unstable_rethrow(error);
    console.error('Sesi pelanggan tidak terbaca', error);
    return null;
  });
  return (
    <Link
      href={customer ? '/akun' : '/akun/masuk'}
      aria-label={customer ? `Akun ${customer.name}` : 'Masuk akun'}
      data-account-slot
      className="hidden h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-[13px] font-bold text-ink transition-colors hover:border-zinc-900 md:inline-flex"
    >
      {customer ? customer.name.charAt(0).toUpperCase() : <User aria-hidden className="h-4 w-4" />}
    </Link>
  );
}
