'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { ExternalLink, Menu } from 'lucide-react';
import { Sheet } from '@/components/ui/Sheet';
import { AdminLogoutButton } from './AdminLogoutButton';
import { ADMIN_GROUPS, ADMIN_TABS, AdminNavList, AdminTabLink, isActive } from './AdminNav';

/** Kerangka admin: sidebar ink di desktop; bilah atas dan tab bawah di HP. */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [more, setMore] = useState(false);
  if (pathname === '/admin/login' || pathname.startsWith('/admin/atur-sandi/')) return <>{children}</>;

  const inTabs = ADMIN_TABS.some((item) => isActive(pathname, item.href));
  const brand = (
    <span className="flex items-center gap-2.5">
      <Image src="/images/brand/kss-logo-light.png" alt="" width={28} height={28} className="h-7 w-7 object-contain" />
      <span className="text-body font-semibold text-white">KSS Admin</span>
    </span>
  );
  // Tautan biasa (muat penuh) ke situs publik agar kerangka admin tidak terbawa.
  const siteLink = (
    // eslint-disable-next-line @next/next/no-html-link-for-pages -- sengaja muat penuh
    <a href="/" className="inline-flex h-11 items-center gap-2 text-body-sm font-semibold text-zinc-300 hover:text-white">
      <ExternalLink aria-hidden className="h-4 w-4" />
      Lihat situs
    </a>
  );

  return (
    <div data-admin-shell className="min-h-screen pb-20 lg:pb-0 lg:pl-[248px]">
      <aside className="kss-block-ink fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col overflow-y-auto px-3 py-5 lg:flex">
        <div className="px-3">{brand}</div>
        <nav aria-label="Menu admin" className="mt-6 flex-1">
          <AdminNavList groups={ADMIN_GROUPS} pathname={pathname} />
        </nav>
        <div className="flex items-center justify-between gap-2 border-t border-white/15 px-3 pt-3">
          {siteLink}
          <AdminLogoutButton />
        </div>
      </aside>

      <header className="kss-block-ink sticky top-0 z-30 flex h-14 items-center justify-between px-4 lg:hidden">
        {brand}
        {siteLink}
      </header>

      {children}

      <nav
        aria-label="Menu admin bawah"
        className="fixed inset-x-0 bottom-0 z-30 grid h-[calc(3.5rem+env(safe-area-inset-bottom))] grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {ADMIN_TABS.map((item) => (
          <AdminTabLink key={item.href} item={item} active={isActive(pathname, item.href)} />
        ))}
        <button
          type="button"
          onClick={() => setMore(true)}
          aria-haspopup="dialog"
          className={`flex flex-col items-center justify-center gap-1 text-micro font-semibold ${inTabs ? 'text-zinc-500' : 'text-ink'}`}
        >
          <Menu aria-hidden className="h-5 w-5" />
          Lainnya
        </button>
      </nav>

      <Sheet open={more} onClose={() => setMore(false)} title="Menu admin">
        <div className="kss-block-ink rounded-md p-2" onClick={() => setMore(false)}>
          <AdminNavList groups={ADMIN_GROUPS} pathname={pathname} />
        </div>
        <div className="mt-4 flex items-center justify-between">
          <span className="text-body-sm text-ink-soft">Sesi admin di perangkat ini</span>
          <AdminLogoutButton />
        </div>
      </Sheet>
    </div>
  );
}
