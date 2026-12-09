'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, ShoppingBag, ArrowUpRight, MessageCircle, MapPin } from 'lucide-react';
import { selectCartCount, useCartStore } from '@/store/useCartStore';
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

const ICON_BTN =
  'relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-white text-zinc-800 transition-colors hover:border-zinc-900';

/**
 * Header gaya marketplace: logo kiri, kolom cari lebar, aksi di kanan; baris kategori di desktop.
 * Menu lain di HP ada di tab bawah ("Lainnya"), jadi tidak ada hamburger.
 */
export function Navbar({ serviceLinks, shopLinks, accountSlot }: NavbarProps) {
  const pathname = usePathname();
  const contact = useContact();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchUsed, setSearchUsed] = useState(false);
  // Setelah pernah dibuka, modal dibiarkan terpasang agar indeksnya tidak dimuat ulang.
  if (isSearchOpen && !searchUsed) setSearchUsed(true);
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

  const retailCartCount = useCartStore(selectCartCount);
  const openRetailCart = useCartStore((state) => state.openCart);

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

  const isActiveLink = (href: string) => pathname === href || (href !== '/' && pathname.startsWith(href));
  const categoryLinks = [
    { href: '/paket-rakitan', label: 'Paket PC' },
    { href: '/konsultasi', label: 'Konsultasi' },
    { href: '/tentang-kami', label: 'Tentang kami' },
  ];

  return (
    <>
      {/* Top bar: tidak sticky */}
      <div className="hidden bg-zinc-950 text-zinc-400 sm:block">
        <div className="kss-container flex h-8 items-center justify-between text-meta">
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
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-tokopedia-brand" />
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
        <div className="kss-container flex h-14 items-center gap-2 sm:gap-3 lg:h-16 lg:gap-6">
          <Link transitionTypes={NAV_TAB} href="/" className="flex shrink-0 items-center gap-2.5" aria-label="KSS Komputer — Beranda">
            <Image src="/images/brand/kss-logo-light.png" width={32} height={32} alt="" className="h-8 w-8 rounded-sm" loading="eager" />
            <span className="hidden flex-col leading-none md:flex">
              <span className="text-[15px] font-bold tracking-[-0.01em] text-zinc-950">KSS Komputer</span>
              <span className="mt-1 text-[11px] text-zinc-500">Bengkel PC · Mangga Dua</span>
            </span>
          </Link>

          {/* Kolom cari lebar; membuka pencarian cepat (Ctrl+K). */}
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            aria-label="Cari paket, jasa, atau produk (Ctrl+K)"
            data-header-search
            className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full border border-line bg-white px-3.5 text-left text-body-sm text-zinc-500 transition-colors hover:border-zinc-900 lg:h-11 lg:max-w-2xl"
          >
            <Search aria-hidden className="h-4 w-4 shrink-0 text-zinc-600" />
            <span className="truncate">
              <span className="sm:hidden">Cari produk, jasa…</span>
              <span className="hidden sm:inline">Cari paket, jasa, atau produk</span>
            </span>
            <kbd className="ml-auto hidden rounded-xs border border-line px-1.5 text-micro text-zinc-500 lg:inline">Ctrl K</kbd>
          </button>

          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              transitionTypes={NAV_FORWARD}
              href="/cek-pesanan"
              aria-current={isActiveLink('/cek-pesanan') ? 'page' : undefined}
              className="hidden h-10 items-center whitespace-nowrap rounded-full px-3 text-[13px] font-semibold text-zinc-700 hover:bg-paper-deep hover:text-ink aria-[current=page]:bg-ink aria-[current=page]:text-white lg:flex"
            >
              Cek pesanan
            </Link>

            {/* Selalu tampil agar lebar header stabil: CS bila tersedia, selain itu WhatsApp. */}
            {csAvailable ? (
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
                className="inline-flex h-10 min-w-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-white px-2.5 text-[13px] font-semibold text-ink transition-colors hover:border-zinc-900"
              >
                <MessageCircle aria-hidden className="h-4 w-4" />
                <span className="hidden xl:inline">CS 24 Jam</span>
              </button>
            ) : (
              <a
                href={waUrl(contact)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat WhatsApp toko (tab baru)"
                className="inline-flex h-10 min-w-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-white px-2.5 text-[13px] font-semibold text-ink transition-colors hover:border-zinc-900"
              >
                <MessageCircle aria-hidden className="h-4 w-4" />
                <span className="hidden xl:inline">WhatsApp</span>
              </a>
            )}

            {accountSlot}

            <button
              type="button"
              onClick={openRetailCart}
              aria-label={`Keranjang eceran${retailCartCount ? `, ${retailCartCount} item` : ''}`}
              className={ICON_BTN}
            >
              <ShoppingBag aria-hidden className="h-4 w-4" />
              {isMounted && retailCartCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-zinc-900 px-1 text-[11px] font-semibold tabular-nums text-white">
                  {retailCartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Baris kategori desktop. */}
        <nav aria-label="Navigasi utama" className="hidden border-t border-line/70 lg:block">
          <div className="kss-container flex h-10 items-center gap-6">
            <NavDropdown variant="tab" label="Jasa & servis" links={serviceLinks} active={isActiveLink('/jasa')} />
            <NavDropdown variant="tab" label="Toko" links={shopLinks} active={isActiveLink('/toko')} />
            {categoryLinks.map((link) => (
              <Link
                key={link.href}
                transitionTypes={NAV_FORWARD}
                href={link.href}
                aria-current={isActiveLink(link.href) ? 'page' : undefined}
                className={`kss-nav-tab ${isActiveLink(link.href) ? 'kss-nav-tab-active' : ''}`}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </nav>
      </header>

      {csUsed && csAvailable && <CsPanel isOpen={isCsOpen} onClose={closeCs} />}
      {searchUsed && <CommandSearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />}
    </>
  );
}
