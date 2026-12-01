import React from 'react';
import Link from 'next/link';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { SlotImage } from '@/components/ui/SlotImage';
import { DEFAULT_WHATSAPP_PHONE } from '@/lib/format';
import { NAV_FORWARD } from '@/lib/motion';

/** Banner dua kolom; di HP gambar berada di atas teks. */
export function HomeConsultBanner() {
  return (
    <section
      id="konsultasi-budget"
      aria-labelledby="judul-konsultasi"
      className="mx-2 mt-3 scroll-mt-20 rounded-lg bg-block-steel py-5 text-ink md:mx-3 md:rounded-xl lg:py-14"
    >
      <div className="kss-container grid items-center gap-4 sm:gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="relative aspect-[2/1] overflow-hidden rounded-lg sm:aspect-[4/3] lg:order-2">
          <SlotImage slot="home.konsultasi" sizes="(max-width: 1023px) 100vw, 592px" />
        </div>
        <div className="flex flex-col items-center text-center sm:pb-4 lg:pb-0">
          <p className="kss-eyebrow">Konsultasi</p>
          <h2
            id="judul-konsultasi"
            className="mt-2 text-[1.625rem] sm:mt-3 sm:max-w-[14ch] sm:text-[clamp(2rem,4vw,3.25rem)] font-extrabold leading-[1.05] tracking-[-0.02em] text-balance"
          >
            Belum yakin spesifikasinya?
          </h2>
          <p className="mt-2 max-w-[42ch] text-body text-ink-soft sm:mt-4">
            Ceritakan kebutuhan dan budget Anda. Rakitan ditawarkan dengan satu harga total.
          </p>
          <div className="mt-4 flex w-full flex-col gap-2 sm:mt-7 sm:w-auto sm:flex-row">
            <Link transitionTypes={NAV_FORWARD} href="/konsultasi" className="kss-btn-primary h-12 px-6 text-sm">
              Mulai konsultasi
              <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
            <a
              href={`https://wa.me/${DEFAULT_WHATSAPP_PHONE}`}
              target="_blank"
              rel="noopener noreferrer"
              className="kss-btn-dark h-12 px-6 text-sm"
            >
              <MessageCircle aria-hidden className="h-4 w-4" />
              Chat WhatsApp
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
