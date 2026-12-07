'use client';

import React from 'react';
import Link from 'next/link';
import { ClipboardList, FileText, Landmark, Wallet, GalleryHorizontal, Hammer, Image as ImageIcon, Info, PanelBottom, ScrollText, Search, LayoutDashboard, LayoutList, Megaphone, MessageCircleQuestionMark, PanelTop, PcCase, Phone, ReceiptText, ShieldCheck, Tags, Type, Users, Wrench } from 'lucide-react';

export interface AdminNavItem {
  href: string;
  label: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
}

const HOME: AdminNavItem = { href: '/admin', label: 'Dasbor', icon: LayoutDashboard };
const HERO: AdminNavItem = { href: '/admin/konten/hero', label: 'Hero', icon: PanelTop };
const BANNER: AdminNavItem = { href: '/admin/konten/banner', label: 'Banner', icon: Tags };
const MEDIA: AdminNavItem = { href: '/admin/media', label: 'Media', icon: ImageIcon };

export const ADMIN_TABS = [HOME, HERO, BANNER, MEDIA];

export const ADMIN_GROUPS: { title: string; items: AdminNavItem[] }[] = [
  { title: 'Ringkasan', items: [HOME] },
  {
    title: 'Konten',
    items: [
      { href: '/admin/konten', label: 'Semua konten', icon: GalleryHorizontal },
      HERO,
      BANNER,
      { href: '/admin/konten/pengumuman', label: 'Pengumuman', icon: Megaphone },
      { href: '/admin/konten/beranda', label: 'Susunan beranda', icon: LayoutList },
      { href: '/admin/konten/teks', label: 'Teks', icon: Type },
      { href: '/admin/konten/kontak', label: 'Kontak', icon: Phone },
      { href: '/admin/konten/faq', label: 'FAQ', icon: MessageCircleQuestionMark },
      { href: '/admin/konten/tentang', label: 'Tentang kami', icon: Info },
      { href: '/admin/konten/footer', label: 'Footer', icon: PanelBottom },
      { href: '/admin/konten/kebijakan', label: 'Kebijakan', icon: ScrollText },
      { href: '/admin/konten/seo', label: 'SEO', icon: Search },
      MEDIA,
    ],
  },
  {
    title: 'Penjualan',
    items: [
      { href: '/admin/pesanan', label: 'Pesanan', icon: ClipboardList },
      { href: '/admin/penawaran', label: 'Penawaran', icon: FileText },
      { href: '/admin/servis', label: 'Servis', icon: Hammer },
      { href: '/admin/pembayaran', label: 'Pembayaran', icon: Wallet },
      { href: '/admin/invoice', label: 'Invoice', icon: ReceiptText },
      { href: '/admin/pengaturan', label: 'Pengaturan', icon: Landmark },
    ],
  },
  {
    title: 'Katalog',
    items: [
      { href: '/admin/katalog/jasa', label: 'Jasa', icon: Wrench },
      { href: '/admin/katalog/paket', label: 'Paket', icon: PcCase },
    ],
  },
  {
    title: 'Alat',
    items: [
      { href: '/admin/pelanggan', label: 'Pelanggan', icon: Users },
    ],
  },
  {
    title: 'Tim dan keamanan',
    items: [
      { href: '/admin/tim', label: 'Tim', icon: Users },
      { href: '/admin/audit', label: 'Log audit', icon: ScrollText },
      { href: '/admin/keamanan', label: 'Keamanan akun', icon: ShieldCheck },
    ],
  },
];

export const isActive = (pathname: string, href: string) => pathname === href;

export function AdminNavList({ groups, pathname }: { groups: typeof ADMIN_GROUPS; pathname: string }) {
  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <div key={group.title}>
          <p className="px-3 text-meta font-semibold text-zinc-400">{group.title}</p>
          <ul className="mt-1">
            {group.items.map(({ href, label, icon: Icon }) => {
              const active = isActive(pathname, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    className={`flex h-11 items-center gap-3 rounded-full px-3 text-body-sm font-semibold transition-colors lg:h-10 ${
                      active ? 'bg-white text-ink' : 'text-zinc-200 hover:bg-white/10'
                    }`}
                  >
                    <Icon aria-hidden className="h-4 w-4" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function AdminTabLink({ item, active }: { item: AdminNavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className={`relative flex flex-col items-center justify-center gap-1 text-micro font-semibold ${active ? 'text-ink' : 'text-zinc-500'}`}
    >
      {active && <span aria-hidden className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-ink" />}
      <Icon aria-hidden className="h-5 w-5" />
      {item.label}
    </Link>
  );
}
