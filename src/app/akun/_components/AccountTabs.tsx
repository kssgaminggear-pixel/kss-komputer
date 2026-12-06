import React from 'react';
import Link from 'next/link';
import { logoutAction } from '../actions';

const TABS = [
  { href: '/akun', label: 'Ringkasan' },
  { href: '/akun/pesanan', label: 'Pesanan' },
  { href: '/akun/servis', label: 'Servis' },
  { href: '/akun/profil', label: 'Profil dan data' },
];

export function AccountTabs({ current }: { current: string }) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-2">
      <nav aria-label="Menu akun" className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={tab.href === current ? 'page' : undefined}
            className={`kss-chip ${tab.href === current ? 'kss-chip-active' : ''}`}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      <form action={logoutAction} className="ml-auto">
        <button type="submit" className="kss-btn-outline h-9">
          Keluar
        </button>
      </form>
    </div>
  );
}
