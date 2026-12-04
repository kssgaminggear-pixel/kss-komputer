import React from 'react';
import Link from 'next/link';
import { ArrowRight, ClipboardList, MessageCircle } from 'lucide-react';
import { HomeClosingMark } from '@/components/home/HomeClosingMark';
import { PcbLines } from '@/components/ui/PcbLines';
import { SlotImage } from '@/components/ui/SlotImage';
import { DEFAULT_WHATSAPP_PHONE } from '@/lib/format';
import { NAV_FORWARD } from '@/lib/motion';

/** Penutup Beranda di bab gelap. */
export function HomeClosing() {
  return (
    <section
      id="konsultasi-budget"
      aria-labelledby="judul-konsultasi"
      className="kss-block-ink relative scroll-mt-20 overflow-hidden py-7 md:mx-3 md:mt-3 md:rounded-xl lg:py-24"
    >
      <HomeClosingMark />
      <PcbLines className="-bottom-6 left-0 w-[38rem] text-white opacity-[0.12]" />
      <div className="kss-container relative grid items-center gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 id="judul-konsultasi" className="max-w-[12ch] text-display text-balance text-white">
            Belum yakin spesifikasinya?
          </h2>
          <p className="mt-4 max-w-[44ch] text-body text-zinc-300">
            Ceritakan kebutuhan dan budget Anda. Rakitan ditawarkan dengan satu harga total.
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap lg:mt-8">
            <a
              href={`https://wa.me/${DEFAULT_WHATSAPP_PHONE}`}
              target="_blank"
              rel="noopener noreferrer"
              className="kss-btn-inverse h-12 px-6 text-sm"
            >
              <MessageCircle aria-hidden className="h-4 w-4" />
              Chat WhatsApp
            </a>
            <Link transitionTypes={NAV_FORWARD} href="/konsultasi" className="kss-btn-outline-dark h-12 px-6 text-sm">
              Mulai konsultasi
              <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
            <Link transitionTypes={NAV_FORWARD} href="/cek-pesanan" className="kss-btn-outline-dark h-12 px-6 text-sm">
              <ClipboardList aria-hidden className="h-4 w-4" />
              Cek pesanan (contoh)
            </Link>
          </div>
        </div>
        <div className="relative hidden aspect-[4/3] overflow-hidden rounded-lg sm:block lg:col-span-5">
          <SlotImage slot="home.konsultasi" sizes="(max-width: 1023px) 100vw, 500px" />
        </div>
      </div>
    </section>
  );
}
