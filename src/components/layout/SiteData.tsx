'use client';

/** Kontak dan gambar jasa dari CMS untuk komponen klien; diisi sekali di layout. */
import React, { createContext, useContext } from 'react';
import { DEFAULT_CONTACT } from '@/lib/contact';
import type { MediaRef, SiteContact } from '@/lib/content/types';

interface SiteData {
  contact: SiteContact;
  /** Hanya jasa yang gambarnya diganti dari admin. */
  serviceImages: Record<string, MediaRef>;
}

const Context = createContext<SiteData>({ contact: DEFAULT_CONTACT, serviceImages: {} });

export function SiteDataProvider({ children, ...value }: SiteData & { children: React.ReactNode }) {
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useContact = () => useContext(Context).contact;
export const useServiceImage = (slug: string) => useContext(Context).serviceImages[slug];
