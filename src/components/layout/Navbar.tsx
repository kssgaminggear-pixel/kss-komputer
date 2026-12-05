'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Search,
  PcCase,
  Store,
  Wrench,
  ShoppingBag,
  Menu,
  X,
  ChevronRight,
  ArrowUpRight,
  ClipboardList,
  MessageSquareText,
  MessageCircle,
  Building2,
  MapPin,
} from 'lucide-react';
import { selectCartCount, useRetailCartStore } from '@/store/useRetailCartStore';
import { DEFAULT_CONTACT, waUrl, whatsappDisplay } from '@/lib/contact';
import { useContact } from '@/components/layout/SiteData';
import dynamic from 'next/dynamic';
import { useHydrated } from '@/lib/useHydrated';
import { NavDropdown, type NavDropdownLink } from '@/components/layout/NavDropdown';
import { useCsAvailable } from '@/components/cs/useCsAvailable';
import { NAV_FORWARD, NAV_TAB } from '@/lib/motion';

// Panel chat dan pencarian (kode serta datanya) baru diunduh saat pertama kali dibuka.
const CsPanel = dynamic(() => import('@/components/cs/CsPanel'), { ssr: false });
const CommandSearchModal = dynamic(() => import('@/components/layout/CommandSearchModal'), { ssr: false });

export interface NavbarProps {
  serviceLinks: NavDropdownLink[];
  shopLinks: NavDropdownLink[];
  /** Tombol akun dari server; kosong selama akun belum aktif. */
  accountSlot?: React.ReactNode;
}

export function Navbar({ serviceLinks, shopLinks, accountSlot }: NavbarProps) {
  const pathname = usePathname();
  const contact = useContact();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchUsed, setSearchUsed] = useState(false);
  // Setelah pernah dibuka, modal dibiarkan terpasang agar indeksnya tidak dimuat ulang.
  if (isSearchOpen && !searchUsed) setSearchUsed(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const isMounted = useHydrated();

  const csAvailable = useCsAvailable() && !pathname.startsWith('/admin');
  const [isCsOpen, setIsCsOpen] = useState(false);
  // Tetap terpasang setelah dibuka agar percakapan tidak hilang saat panel ditutup.
  const [csUsed, setCsUsed] = useState(false);
  const csButton = useRef<HTMLButtonElement>(null);
  const closeCs = useCallback(() => {
    setIsCsOpen(false);
    csButton.current?.focus();
  }, []);

  // Reset mobile menu saat pathname berubah
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setIsMobileMenuOpen(false);
  }

  const retailCartCount = useRetailCartStore(selectCartCount);
  const openRetailCart = useRetailCartStore((state) => state.openCart);

  // Keyboard shortcut Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const navLinks = [
    { href: '/jasa', label: 'Jasa & Servis', icon: Wrench },
    { href: '/paket-rakitan', label: 'Paket Siap Pakai', icon: PcCase },
    { href: '/toko', label: 'Toko', icon: Store },
    { href: '/cek-pesanan', label: 'Cek Pesanan', icon: ClipboardList },
    { href: '/konsultasi', label: 'Konsultasi', icon: MessageSquareText },
    { href: '/tentang-kami', label: 'Tentang Kami', icon: Building2 },
  ];

  const isActiveLink = (href: string) => pathname === href || (href !== '/' && pathname.startsWith(href));

  return (
    <>
      {/* Top bar: tidak sticky */}
      <div className="hidden bg-zinc-950 text-zinc-400 sm:block">
        <div className="kss-container flex h-8 items-center justify-between text-micro">
          <div className="flex items-center gap-5">
            <span className="flex items-center gap-1.5 text-zinc-200">
              <MapPin aria-hidden className="h-3 w-3 text-orange-500" />
              {contact.area}
            </span>
            <span className="hidden lg:inline">{contact.hours === DEFAULT_CONTACT.hours ? 'Sen–Sab · 09.00–18.00 WIB' : contact.hours}</span>
          </div>
          <div className="flex items-center gap-5">
            <span className="hidden md:inline">Garansi distributor</span>
            <a
              href={contact.tokopediaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-zinc-200 transition-colors hover:text-white"
            >
              <span aria-hidden className="h-1.5 w-1.5 bg-tokopedia-brand" />
              Tokopedia
              <ArrowUpRight aria-hidden className="h-3 w-3" />
            </a>
            <a
              href={waUrl(contact)}
              target="_blank"
              rel="noopener noreferrer"
              className="tabular-nums text-zinc-200 transition-colors hover:text-white"
            >
              WA {whatsappDisplay(contact.whatsapp)}
            </a>
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-line bg-paper [view-transition-name:site-header]">
        <div className="kss-container flex h-14 items-center gap-4 md:h-16 lg:grid lg:grid-cols-[1fr_auto_1fr]">
          <Link transitionTypes={NAV_TAB}
            href="/"
            className="flex shrink-0 items-center gap-2.5 lg:order-2"
            aria-label="KSS Komputer — Beranda"
          >
            <Image
              src="/images/brand/kss-logo-light.png"
              width={32}
              height={32}
              alt=""
              className="h-8 w-8 rounded-sm"
              loading="eager"
            />
            <span className="hidden flex-col leading-none sm:flex">
              <span className="text-[15px] font-bold tracking-[-0.02em] text-zinc-950">
                KSS Komputer
              </span>
              <span className="mt-1 text-[11px] text-zinc-500">
                Bengkel PC · Mangga Dua
              </span>
            </span>
          </Link>

          {/* Desktop: dropdown di kiri, logo di tengah, aksi di kanan. */}
          <nav aria-label="Navigasi utama" className="hidden items-center gap-2 lg:order-1 lg:flex">
            <NavDropdown label="Layanan" links={serviceLinks} active={isActiveLink('/jasa')} />
            <NavDropdown
              label="Toko"
              links={shopLinks}
              active={isActiveLink('/toko') || isActiveLink('/paket-rakitan')}
            />
          </nav>

          <div className="ml-auto flex items-center gap-2 lg:order-3 lg:ml-0 lg:justify-end">
            <Link transitionTypes={NAV_FORWARD}
              href="/cek-pesanan"
              aria-current={isActiveLink('/cek-pesanan') ? 'page' : undefined}
              className="hidden h-9 items-center whitespace-nowrap rounded-full px-3 text-[13px] font-semibold text-zinc-700 hover:bg-paper-deep hover:text-ink aria-[current=page]:bg-ink aria-[current=page]:text-white lg:flex"
            >
              Cek pesanan
            </Link>
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Cari (Ctrl+K)"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-zinc-500 transition-colors hover:border-zinc-900 hover:text-zinc-900"
            >
              <Search aria-hidden className="h-4 w-4" />
            </button>
            <Link transitionTypes={NAV_FORWARD} href="/konsultasi" className="kss-btn-dark hidden h-9 px-3 lg:inline-flex">
              Konsultasi
            </Link>

            {csAvailable && (
              <button
                ref={csButton}
                type="button"
                onClick={() => {
                  setCsUsed(true);
                  setIsCsOpen((open) => !open);
                }}
                aria-label="Buka CS 24 Jam"
                aria-expanded={isCsOpen}
                data-cs-trigger
                className="inline-flex h-9 min-w-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-white px-2.5 text-[13px] font-semibold text-ink transition-colors hover:border-zinc-900"
              >
                <MessageCircle aria-hidden className="h-4 w-4" />
                <span className="max-[359px]:hidden lg:hidden xl:inline">CS 24 Jam</span>
              </button>
            )}

            {accountSlot}

            <button
              type="button"
              onClick={openRetailCart}
              aria-label={`Keranjang eceran${retailCartCount ? `, ${retailCartCount} item` : ''}`}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-zinc-800 transition-colors hover:border-zinc-900"
            >
              <ShoppingBag aria-hidden className="h-4 w-4" />
              {isMounted && retailCartCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-zinc-900 px-1 font-mono text-[11px] font-semibold tabular-nums text-white">
                  {retailCartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-zinc-800 transition-colors hover:border-zinc-900 lg:hidden"
              aria-label="Buka menu"
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? (
                <X aria-hidden className="h-4 w-4" />
              ) : (
                <Menu aria-hidden className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className="kss-hinge-down border-t border-line bg-paper lg:hidden">
            <nav aria-label="Menu" className="kss-container kss-hinge-items divide-y divide-zinc-100">
              {navLinks.map((item) => {
                const Icon = item.icon;
                const active = isActiveLink(item.href);
                return (
                  <Link transitionTypes={NAV_FORWARD}
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`flex h-12 items-center gap-3 text-[15px] ${
                      active ? 'font-semibold text-zinc-950' : 'text-zinc-700'
                    }`}
                  >
                    <Icon
                      aria-hidden
                      className={`h-4 w-4 ${active ? 'text-orange-600' : 'text-zinc-400'}`}
                    />
                    {item.label}
                    <ChevronRight aria-hidden className="ml-auto h-4 w-4 text-zinc-300" />
                  </Link>
                );
              })}
            </nav>
            <div className="kss-container grid grid-cols-2 gap-2 border-t border-zinc-200 py-3">
              <Link transitionTypes={NAV_FORWARD} href="/konsultasi" className="kss-btn-primary">
                Konsultasi
              </Link>
              <a
                href={waUrl(contact)}
                target="_blank"
                rel="noopener noreferrer"
                className="kss-btn-wa"
              >
                <MessageCircle aria-hidden className="h-4 w-4" />
                WhatsApp
              </a>
            </div>
          </div>
        )}
      </header>

      {csUsed && csAvailable && <CsPanel isOpen={isCsOpen} onClose={closeCs} />}
      {searchUsed && <CommandSearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />}
    </>
  );
}
