/** Turunan tampilan dari kontak toko. Murni, aman dipakai server dan klien. */
import { ADMIN_WHATSAPP, STORE_ADDRESS, STORE_AREA, STORE_OPERATIONAL_HOURS, TOKOPEDIA_STORE_URL } from './constants';
import type { SiteContact } from './content/types';

export const DEFAULT_CONTACT: SiteContact = {
  whatsapp: ADMIN_WHATSAPP,
  address: STORE_ADDRESS,
  area: STORE_AREA,
  hours: STORE_OPERATIONAL_HOURS,
  tokopediaUrl: TOKOPEDIA_STORE_URL,
};

/** `62896…` menjadi `0896-7543-7066`. */
export const whatsappDisplay = (phone: string) =>
  `0${phone.slice(2)}`.replace(/^(\d{4})(\d{4})(\d+)$/, '$1-$2-$3');

export const waUrl = (contact: SiteContact, text?: string) =>
  `https://wa.me/${contact.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

/** Alamat tanpa nama kota di belakang. */
export const streetOf = (contact: SiteContact) => contact.address.replace(/,\s*Jakarta$/i, '');

/** "Senin - Sabtu, 09:00 - 18:00 WIB" dipecah menjadi hari dan jam. */
export function hoursParts(contact: SiteContact): { days?: string; time: string } {
  const at = contact.hours.indexOf(', ');
  return at < 0 ? { time: contact.hours } : { days: contact.hours.slice(0, at), time: contact.hours.slice(at + 2) };
}

export const mapsSearchUrl = (contact: SiteContact) =>
  contact.mapsUrl ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contact.address)}`;
