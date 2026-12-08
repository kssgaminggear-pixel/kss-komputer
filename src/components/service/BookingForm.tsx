'use client';

import React, { useId, useState } from 'react';
import {
  CalendarClock,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import { generateServiceBookingWAMessage } from '@/lib/format';
import { SERVICE_DEVICE_TYPES } from '@/lib/constants';
import { useContact } from '@/components/layout/SiteData';
import { saveBookingAction, type BookingResult } from '@/app/jasa/booking-action';

export interface BookingFormProps {
  serviceTitle: string;
}

const TIME_OPTIONS = ['10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

export function BookingForm({ serviceTitle }: BookingFormProps) {
  const contact = useContact();
  // Formulir bisa ada dua kali di satu halaman (panel desktop dan laci).
  const id = useId();
  const [customerName, setCustomerName] = useState('');
  const [customerWa, setCustomerWa] = useState('');
  const [deviceType, setDeviceType] = useState<string>(SERVICE_DEVICE_TYPES[0]);
  const [problemDescription, setProblemDescription] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredTime, setPreferredTime] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [booking, setBooking] = useState<BookingResult | null>(null);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!customerName.trim() || !customerWa.trim() || !problemDescription.trim()) {
      setError('Nama, nomor WhatsApp, dan keluhan wajib diisi.');
      return;
    }

    setError(null);
    const url = generateServiceBookingWAMessage(contact.whatsapp, {
      serviceTitle,
      customerName: customerName.trim(),
      deviceType,
      problemDescription: problemDescription.trim(),
      preferredDate: preferredDate || undefined,
      preferredTime: preferredTime || undefined,
    });

    window.open(url, '_blank', 'noopener,noreferrer');

    // Salinan tersimpan di server bila penyimpanan aktif; kegagalan tidak menghalangi jalur WhatsApp.
    setBooking(null);
    saveBookingAction({
      name: customerName,
      phoneWa: customerWa,
      device: deviceType,
      complaint: [
        problemDescription.trim(),
        preferredDate && `Tanggal pilihan: ${preferredDate}`,
        preferredTime && `Jam pilihan: ${preferredTime}`,
      ]
        .filter(Boolean)
        .join('\n'),
      service: serviceTitle,
    })
      .then(setBooking)
      .catch(() => setBooking(null));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label htmlFor={`${id}-name`} className="mb-1 block text-meta font-semibold text-ink">
          Nama lengkap
        </label>
        <input
          id={`${id}-name`}
          type="text"
          value={customerName}
          onChange={(event) => setCustomerName(event.target.value)}
          placeholder="Contoh: Budi Santoso"
          className="kss-input w-full"
        />
      </div>

      <div>
        <label htmlFor={`${id}-wa`} className="mb-1 block text-meta font-semibold text-ink">
          No. WhatsApp
        </label>
        <input
          id={`${id}-wa`}
          type="tel"
          value={customerWa}
          onChange={(event) => setCustomerWa(event.target.value)}
          placeholder="08xxxxxxxxxx"
          className="kss-input w-full tabular-nums"
        />
      </div>

      <div>
        <label htmlFor={`${id}-device`} className="mb-1 block text-meta font-semibold text-ink">
          Tipe perangkat
        </label>
        <select
          id={`${id}-device`}
          value={deviceType}
          onChange={(event) => setDeviceType(event.target.value)}
          className="kss-input w-full"
        >
          {SERVICE_DEVICE_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={`${id}-problem`} className="mb-1 block text-meta font-semibold text-ink">
          Keluhan / kebutuhan
        </label>
        <textarea
          id={`${id}-problem`}
          rows={3}
          value={problemDescription}
          onChange={(event) => setProblemDescription(event.target.value)}
          placeholder="Ceritakan gejala kerusakan atau kebutuhan Anda..."
          className="kss-input h-auto w-full py-2"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor={`${id}-date`} className="mb-1 block text-meta font-semibold text-ink">
            Tanggal
          </label>
          <input
            id={`${id}-date`}
            type="date"
            value={preferredDate}
            onChange={(event) => setPreferredDate(event.target.value)}
            className="kss-input w-full tabular-nums"
          />
        </div>
        <div>
          <label htmlFor={`${id}-time`} className="mb-1 block text-meta font-semibold text-ink">
            Jam
          </label>
          <select
            id={`${id}-time`}
            value={preferredTime}
            onChange={(event) => setPreferredTime(event.target.value)}
            className="kss-input w-full tabular-nums"
          >
            <option value="">Fleksibel</option>
            {TIME_OPTIONS.map((time) => (
              <option key={time} value={time}>
                {time} WIB
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-md border border-red-500/20 bg-red-500/5 px-3 py-2 text-meta font-semibold text-red-600">
          {error}
        </p>
      )}

      {booking?.saved && (
        <p role="status" className="rounded-md border border-emerald-700/25 bg-emerald-50 px-3 py-2 text-meta font-semibold text-emerald-700">
          Booking tersimpan. Kode servis <span className="kss-code">{booking.code}</span>. Untuk mengecek status, pakai kode ini dan 4 digit akhir nomor WhatsApp Anda di halaman Cek pesanan.
        </p>
      )}

      <button
        type="submit"
        className="kss-btn-dark h-12 w-full text-sm"
      >
        <MessageCircle className="h-4 w-4" />
        <span>Kirim booking via WhatsApp</span>
      </button>

      <div className="flex items-start gap-2 border-t border-zinc-100 pt-3 text-meta text-zinc-500">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink" />
        <span>
          Pesan akan dibuat otomatis dan dikirim ke teknisi KSS. Jadwal dikonfirmasi
          manual sebelum pengerjaan.
        </span>
      </div>

      <div className="flex items-center gap-1.5 text-meta text-zinc-500">
        <CalendarClock className="h-3 w-3" />
        <span>Jam toko: {contact.hours}</span>
      </div>
    </form>
  );
}
