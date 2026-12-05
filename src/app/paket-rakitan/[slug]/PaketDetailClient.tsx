'use client';

import React, { useId, useRef, useState } from 'react';
import Link from 'next/link';
import { Box, Check, ChevronRight, Clock, ExternalLink, MessageCircle, ShieldCheck, Wrench } from 'lucide-react';
import { generateWhatsAppOrderUrl } from '@/lib/format';
import type { PublicPrebuiltPCDTO } from '@/lib/sanitizer';
import type { PackageSpecCategory } from '@/lib/store-packages';
import { getPackageImage } from '@/lib/package-images';
import type { FaqItem } from '@/lib/content/types';
import { useContact } from '@/components/layout/SiteData';
import { PaymentInfo } from '@/components/payment/PaymentInfo';
import { Price } from '@/components/ui/Price';
import { Gallery } from '@/components/ui/Gallery';
import { StickyBuyBar } from '@/components/ui/StickyBuyBar';
import { PaketIsi3d } from '@/components/three/PaketIsi3d';
import { AddToCartButton } from '@/components/toko/AddToCartButton';
import { NAV_BACK } from '@/lib/motion';

const INCLUDED = [
  { icon: Wrench, title: 'Perakitan dan instalasi', text: 'Sudah masuk dalam total harga paket.' },
  { icon: ShieldCheck, title: 'Garansi distributor', text: 'Sesuai ketentuan tiap komponen.' },
  { icon: Clock, title: 'Jadwal selesai', text: 'Dikonfirmasi lewat WhatsApp.' },
];

export default function PaketDetailContent({
  pkg,
  faqs,
  checkout = false,
}: {
  pkg: PublicPrebuiltPCDTO;
  faqs: FaqItem[];
  checkout?: boolean;
}) {
  const contact = useContact();
  // Bagian yang sedang disorot pada model 3D.
  const [focusCategory, setFocusCategory] = useState<PackageSpecCategory | null>(null);

  const handleWhatsAppCheckout = () => {
    const url = generateWhatsAppOrderUrl(contact.whatsapp, {
      buildName: pkg.name,
      items: pkg.specs.map((spec) => ({
        category: spec.category === 'input' || spec.category === 'wireless' ? spec.label : spec.category,
        name: spec.name,
        quantity: 1,
      })),
      totalPrice: pkg.totalBundlePrice,
    });
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const image = pkg.gallery?.[0] ?? getPackageImage(pkg.slug);
  // Unik per paket: Next menyimpan halaman sebelumnya secara tersembunyi di DOM.
  const orderId = `pesan-${pkg.slug}`;

  return (
    <>
      <div className="kss-container pt-4">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-body-sm text-zinc-600">
          <Link transitionTypes={NAV_BACK} href="/" className="hover:text-ink">Beranda</Link>
          <ChevronRight aria-hidden className="h-3.5 w-3.5" />
          <Link transitionTypes={NAV_BACK} href="/toko" className="hover:text-ink">Toko</Link>
          <ChevronRight aria-hidden className="h-3.5 w-3.5" />
          <Link transitionTypes={NAV_BACK} href="/paket-rakitan" className="hover:text-ink">Paket PC siap pakai</Link>
          <ChevronRight aria-hidden className="h-3.5 w-3.5" />
          <span aria-current="page" className="font-semibold text-ink">{pkg.name}</span>
        </nav>
      </div>

      {/* HP: galeri, nama, rincian, lalu kartu pesan. Desktop: panel kanan lengket. */}
      <div className="kss-container grid grid-cols-1 gap-6 pb-10 pt-4 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-x-10">
        <div className="order-1 min-w-0 max-lg:-mx-4 max-lg:px-2 sm:max-lg:mx-0 sm:max-lg:px-0 lg:col-start-1 lg:row-start-1">
          <Gallery
            variant="unit"
            morphName={`paket-${pkg.slug}`}
            images={[
              { src: image, alt: image ? `Foto unit ${pkg.name}` : `Foto unit ${pkg.name} belum tersedia` },
              ...(pkg.gallery?.slice(1) ?? []).map((src, index) => ({ src, alt: `Foto ${index + 2} ${pkg.name}` })),
            ]}
            extra={{
              label: 'Isi paket 3D',
              icon: <Box aria-hidden className="h-4 w-4" />,
              content: <PaketIsi3d parts={pkg.specs} active={focusCategory} onSelect={setFocusCategory} />,
            }}
          />
        </div>

        <aside className="contents lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:flex lg:flex-col lg:gap-4 lg:self-start">
          <div className="order-2 min-w-0">
            <p className="kss-eyebrow">PC rakitan siap pakai</p>
            <h1 className="mt-2 text-h1-page text-balance text-ink">
              {/* Tiap kata utuh agar "i9-14900K" tidak patah di tanda hubung. */}
              {pkg.name.split(' ').map((word, index) => (
                <React.Fragment key={index}>
                  {index > 0 && ' '}
                  <span className="whitespace-nowrap">{word}</span>
                </React.Fragment>
              ))}
            </h1>
            <ul className="mt-3 flex flex-wrap gap-2">
              {[pkg.platform, ...pkg.highlights].map((value) => (
                <li key={value} className="flex items-center gap-1.5 rounded-full bg-paper-deep px-3 py-1.5 text-body-sm text-ink">
                  <Check aria-hidden className="h-3.5 w-3.5 shrink-0" />
                  {value}
                </li>
              ))}
            </ul>
            <p className="mt-3 max-w-[60ch] text-body text-ink-soft">{pkg.description}</p>
          </div>

          <div id={orderId} data-order-card className="kss-card-float order-4 scroll-mt-24 border border-line p-5">
            <span className="kss-label block text-zinc-600">Total harga paket siap pakai</span>
            <Price value={pkg.totalBundlePrice} className="text-[clamp(2.25rem,4vw,3.25rem)] leading-tight text-ink" />
            <p className="text-body-sm text-ink">Sudah termasuk perakitan dan instalasi</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <button type="button" onClick={handleWhatsAppCheckout} className="kss-btn-dark h-12 w-full text-sm">
                <MessageCircle aria-hidden className="h-4 w-4" />
                Pesan via WhatsApp
              </button>
              <a href={pkg.tokopediaUrl} target="_blank" rel="noopener noreferrer" className="kss-btn-tokopedia h-12 w-full text-sm">
                Beli di Tokopedia
                <ExternalLink aria-hidden className="h-4 w-4" />
              </a>
            </div>
            {checkout ? (
              // Satu baris "total paket"; rincian harga komponen tidak pernah ada.
              <AddToCartButton
                label="Tambah ke keranjang"
                className="mt-2 h-12 w-full"
                product={{
                  kind: 'paket',
                  id: pkg.slug,
                  slug: pkg.slug,
                  name: pkg.name,
                  unitPrice: pkg.totalBundlePrice,
                  image,
                  tokopediaUrl: pkg.tokopediaUrl,
                }}
              />
            ) : (
              <div className="mt-3">
                <PaymentInfo />
              </div>
            )}
          </div>
        </aside>

        <div className="order-3 min-w-0 lg:col-start-1 lg:row-start-2">
          <DetailTabs
            tabs={[
              {
                label: 'Spesifikasi',
                content: (
                  <section aria-label="Spesifikasi paket" data-spec-list>
                    <p className="text-body-sm text-zinc-600">
                      Mengikuti listing Tokopedia. Stok dan pilihan tambahan RAM atau penyimpanan ditanyakan lewat WhatsApp.
                    </p>
                    <dl className="mt-3 divide-y divide-line rounded-lg border border-line bg-white">
                      {pkg.specs.map((spec) => (
                        <div key={spec.category} className="grid gap-1 px-4 py-3 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-4">
                          <dt className="text-body-sm text-zinc-600">{spec.label}</dt>
                          <dd className="text-body-sm font-semibold text-ink">{spec.name}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                ),
              },
              {
                label: 'Termasuk',
                content: (
                  <ul className="grid gap-3 sm:grid-cols-3">
                    {INCLUDED.map(({ icon: Icon, title, text }) => (
                      <li key={title} className="rounded-md border border-line bg-white p-4">
                        <Icon aria-hidden className="h-4 w-4 text-ink" />
                        <p className="mt-3 text-title text-ink">{title}</p>
                        <p className="mt-1 text-body-sm text-ink-soft">{text}</p>
                      </li>
                    ))}
                  </ul>
                ),
              },
              ...(faqs.length ? [{
                label: 'FAQ',
                content: (
                  <div className="divide-y divide-line rounded-lg border border-line bg-white">
                    {faqs.map((faq) => (
                      <details key={faq.q} className="px-4">
                        <summary className="min-h-12 cursor-pointer py-3 text-body-sm font-semibold text-ink">{faq.q}</summary>
                        <p className="pb-3 text-body-sm text-ink-soft">{faq.a}</p>
                      </details>
                    ))}
                  </div>
                ),
              }] : []),
            ]}
          />
        </div>
      </div>

      <StickyBuyBar
        hideNear={orderId}
        summary={
          <>
            <span className="block text-meta text-zinc-600">Total paket</span>
            <Price value={pkg.totalBundlePrice} className="text-lg text-ink" />
          </>
        }
        action={
          <>
            <button type="button" onClick={handleWhatsAppCheckout} className="kss-btn-dark h-11 px-4">
              <MessageCircle aria-hidden className="h-4 w-4" />
              Pesan
            </button>
            <a href={pkg.tokopediaUrl} target="_blank" rel="noopener noreferrer" className="kss-btn-tokopedia h-11 px-4">
              Tokopedia
            </a>
          </>
        }
      />
    </>
  );
}

/** Tab rincian; semua panel ada di HTML, yang tidak dipilih disembunyikan. */
function DetailTabs({ tabs }: { tabs: Array<{ label: string; content: React.ReactNode }> }) {
  const [selected, setSelected] = useState(0);
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const id = useId();

  const move = (event: React.KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (selected + step + tabs.length) % tabs.length;
    setSelected(next);
    buttons.current[next]?.focus();
  };

  return (
    <div>
      <div role="tablist" aria-label="Rincian paket" onKeyDown={move} className="flex gap-2">
        {tabs.map((tab, index) => (
          <button
            key={tab.label}
            ref={(element) => {
              buttons.current[index] = element;
            }}
            id={`${id}-tab-${index}`}
            type="button"
            role="tab"
            aria-selected={index === selected}
            aria-controls={`${id}-panel-${index}`}
            tabIndex={index === selected ? 0 : -1}
            onClick={() => setSelected(index)}
            className={`kss-chip h-11 px-4 ${index === selected ? 'kss-chip-active' : ''}`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab, index) => (
        <div
          key={tab.label}
          id={`${id}-panel-${index}`}
          role="tabpanel"
          aria-labelledby={`${id}-tab-${index}`}
          hidden={index !== selected}
          className="mt-4"
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
