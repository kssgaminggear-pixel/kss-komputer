'use client';

import React, { Suspense, useActionState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { MessageCircle, Search, Wrench } from 'lucide-react';
import { SubmitButton } from '@/components/account/fields';
import { TicketTimeline } from '@/components/service/TicketTimeline';
import { PcbLines } from '@/components/ui/PcbLines';
import { Price } from '@/components/ui/Price';
import { SlotImage } from '@/components/ui/SlotImage';
import { useContact, useWaTemplates } from '@/components/layout/SiteData';
import { fillWa } from '@/lib/content/wa';
import { trackTicketAction, type TrackingState } from './actions';

const EMPTY: TrackingState = {};

function waUrl(whatsapp: string, text?: string) {
  return `https://wa.me/${whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

/** Mode `off`: tidak ada data pelanggan di server ini, jadi halaman hanya menjelaskan jalur yang benar-benar ada. */
function TrackingOff() {
  const contact = useContact();
  const templates = useWaTemplates();
  return (
    <section className="kss-block kss-block-butter relative mt-2 overflow-hidden md:mt-3">
      <PcbLines className="-right-16 top-0 w-[32rem] text-ink opacity-[0.08]" />
      <div className="kss-container relative grid gap-6 py-8 lg:grid-cols-12 lg:items-center lg:py-14">
        <div className="lg:col-span-7">
          <h1 className="text-h1-page text-balance text-ink">Pelacakan online belum aktif</h1>
          <p className="mt-3 max-w-[56ch] text-body text-ink-soft">
            Untuk saat ini status servis dan rakitan dikabarkan teknisi langsung lewat WhatsApp. Kirim kode servis atau nama Anda, kami
            balas dengan kabar terbaru.
          </p>
          <a
            href={waUrl(contact.whatsapp, fillWa(templates.trackAsk))}
            target="_blank"
            rel="noopener noreferrer"
            className="kss-btn-wa mt-5 h-12 px-6 text-sm"
          >
            <MessageCircle aria-hidden className="h-4 w-4" />
            Tanya status lewat WhatsApp
          </a>
        </div>
        <div className="relative hidden aspect-[4/3] overflow-hidden rounded-lg lg:col-span-5 lg:block">
          <SlotImage slot="jasa.service-troubleshoot-hardware" sizes="(min-width: 1024px) 500px, 1px" />
        </div>
      </div>
    </section>
  );
}

function TrackingForm({ accounts }: { accounts: boolean }) {
  const contact = useContact();
  const templates = useWaTemplates();
  const params = useSearchParams();
  const [state, action, pending] = useActionState(trackTicketAction, EMPTY);
  const { result } = state;
  const initialCode = (params.get('code') ?? '').toUpperCase().slice(0, 20);

  return (
    <div>
      <section className="kss-block kss-block-butter relative mt-2 overflow-hidden md:mt-3">
        <PcbLines className="-right-16 top-0 w-[32rem] text-ink opacity-[0.08]" />
        <div className="kss-container relative grid gap-6 py-6 lg:grid-cols-12 lg:items-center lg:py-12">
          <div className="lg:col-span-7">
            <h1 className="text-h1-page text-balance text-ink">Cek status servis</h1>
            <p className="mt-2 max-w-[56ch] text-body text-ink-soft">
              Masukkan kode servis dari teknisi dan 4 digit akhir nomor WhatsApp yang Anda daftarkan.
            </p>

            <form action={action} className="mt-5 rounded-lg bg-white p-4 sm:p-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="tracking-code" className="kss-field-label">
                    Kode servis
                  </label>
                  <input
                    id="tracking-code"
                    name="code"
                    type="text"
                    required
                    autoComplete="off"
                    defaultValue={state.code ?? initialCode}
                    key={state.code ?? initialCode}
                    placeholder="SRV-XXXX-XXXX"
                    className="kss-input h-12 w-full font-mono text-base uppercase tracking-wide"
                  />
                </div>
                <div>
                  <label htmlFor="tracking-phone" className="kss-field-label">
                    4 digit akhir nomor WhatsApp
                  </label>
                  <input
                    id="tracking-phone"
                    name="last4"
                    type="text"
                    required
                    inputMode="numeric"
                    pattern="\d{4}"
                    maxLength={4}
                    autoComplete="off"
                    placeholder="1234"
                    className="kss-input h-12 w-full font-mono text-base tracking-widest"
                  />
                </div>
              </div>
              {state.error && (
                <p role="alert" className="mt-3 rounded-sm border border-red-700/25 bg-red-50 px-3 py-2 text-body-sm font-semibold text-red-700">
                  {state.error}
                </p>
              )}
              <SubmitButton pending={pending} className="kss-btn-primary mt-4 h-12 w-full px-6 text-sm sm:w-auto">
                <Search aria-hidden className="h-4 w-4" />
                Cek status
              </SubmitButton>
              <p className="mt-3 text-meta text-ink-soft">
                Kode ada di bukti penerimaan atau pesan WhatsApp dari teknisi.
                {accounts && (
                  <>
                    {' '}
                    Pesanan toko dilihat di{' '}
                    <Link href="/akun/pesanan" className="kss-link">
                      akun Anda
                    </Link>
                    .
                  </>
                )}
              </p>
            </form>
          </div>
          <div className="relative hidden aspect-[4/3] overflow-hidden rounded-lg lg:col-span-5 lg:block">
            <SlotImage slot="jasa.service-troubleshoot-hardware" sizes="(min-width: 1024px) 500px, 1px" />
          </div>
        </div>
      </section>

      <div className="kss-container py-6 lg:py-10" aria-live="polite">
        {result && (
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
            <div className="rounded-lg border border-line bg-white p-5">
              <span className="kss-label text-zinc-500">Kode servis</span>
              <p className="kss-code mt-1 text-title text-ink">{result.code}</p>
              <ul className="mt-3 space-y-2 text-body-sm text-ink-soft">
                <li className="flex items-start gap-2">
                  <Wrench aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
                  {result.device}
                </li>
                <li>Atas nama {result.maskedName}</li>
                {result.estimateIdr !== null && (
                  <li>
                    Estimasi biaya <Price value={result.estimateIdr} className="text-ink" />
                  </li>
                )}
              </ul>
              <a
                href={waUrl(contact.whatsapp, fillWa(templates.ticketAsk, { kode: result.code }))}
                target="_blank"
                rel="noopener noreferrer"
                className="kss-btn-wa mt-4 h-11 w-full"
              >
                <MessageCircle aria-hidden className="h-4 w-4" />
                Tanya teknisi via WhatsApp
              </a>
            </div>
            <div className="rounded-lg border border-line bg-white p-5 lg:col-span-2">
              <h2 className="text-h3 text-ink">Progres pengerjaan</h2>
              <div className="mt-4">
                <TicketTimeline
                  stage={result.stage}
                  events={result.events.map((event) => ({ stage: event.stage, note: event.note, at: event.at }))}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CekPesananClient({ enabled, accounts }: { enabled: boolean; accounts: boolean }) {
  return (
    <div className="min-h-screen">
      {enabled ? (
        <Suspense fallback={<div className="min-h-screen px-4 py-16 text-center text-body-sm text-zinc-500">Memuat halaman pelacakan...</div>}>
          <TrackingForm accounts={accounts} />
        </Suspense>
      ) : (
        <TrackingOff />
      )}
    </div>
  );
}
