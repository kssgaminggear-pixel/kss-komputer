'use client';

/** Kontak, gambar, pesan WhatsApp, dan nama status dari CMS untuk komponen klien; diisi sekali di layout. */
import React, { createContext, useContext } from 'react';
import { DEFAULT_CONTACT } from '@/lib/contact';
import { DEFAULT_LABELS } from '@/lib/content/labels';
import type { MediaRef, SiteContact, SiteLabels, SlotOverrides, WaTemplates } from '@/lib/content/types';
import { DEFAULT_WA } from '@/lib/content/wa';

interface SiteData {
  contact: SiteContact;
  /** Hanya jasa yang gambarnya diganti dari admin. */
  serviceImages: Record<string, MediaRef>;
  wa?: WaTemplates;
  labels?: SiteLabels;
  /** Slot gambar yang dipetakan ulang dari admin. */
  slots?: SlotOverrides;
}

const Context = createContext<SiteData>({ contact: DEFAULT_CONTACT, serviceImages: {} });

export function SiteDataProvider({ children, ...value }: SiteData & { children: React.ReactNode }) {
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useContact = () => useContext(Context).contact;
export const useServiceImage = (slug: string) => useContext(Context).serviceImages[slug];
export const useWaTemplates = (): WaTemplates => useContext(Context).wa ?? DEFAULT_WA;
export const useLabels = (): SiteLabels => useContext(Context).labels ?? DEFAULT_LABELS;
export const useSlotOverride = (id?: string): MediaRef | undefined => {
  const slots = useContext(Context).slots;
  return id && slots ? slots[id] : undefined;
};
