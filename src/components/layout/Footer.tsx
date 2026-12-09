import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, MessageCircle } from 'lucide-react';
import { TOKOPEDIA_STORE_URL } from '@/lib/constants';
import { waUrl, whatsappDisplay } from '@/lib/contact';
import { getContent } from '@/lib/content/get';
import { POLICY_SLUGS } from '@/lib/content/types';

export async function Footer() {
  const currentYear = 2026;
  const [store, footer, policies] = await Promise.all([
    getContent('site.contact'),
    getContent('site.footer'),
    Promise.all(POLICY_SLUGS.map((slug) => getContent(`page.policy.${slug}` as const))),
  ]);
  // Tautan kebijakan hanya muncul setelah pemilik menerbitkan isinya.
  const policyLinks = POLICY_SLUGS.flatMap((slug, index) =>
    policies[index].body.trim() ? [{ href: `/kebijakan/${slug}`, label: policies[index].title }] : []
  );
  const links = [...footer.links, ...policyLinks];

  const contact: Array<[string, React.ReactNode]> = [
    ['Alamat', store.address],
    ['Jam', store.hours],
    [
      'WhatsApp',
      <a
        key="wa"
        href={waUrl(store)}
        className="kss-num transition-colors hover:text-white"
      >
        {whatsappDisplay(store.whatsapp)}
      </a>,
    ],
    ...(store.email
      ? ([
          [
            'Email',
            <a key="email" href={`mailto:${store.email}`} className="break-all transition-colors hover:text-white">
              {store.email}
            </a>,
          ],
        ] as Array<[string, React.ReactNode]>)
      : []),
    ...((store.socials ?? []).length > 0
      ? ([
          [
            'Sosial',
            <span key="socials" className="flex flex-wrap gap-x-3 gap-y-1">
              {(store.socials ?? []).map((social) => (
                <a key={social.href} href={social.href} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-white">
                  {social.label}
                </a>
              ))}
            </span>,
          ],
        ] as Array<[string, React.ReactNode]>)
      : []),
  ];

  return (
    <footer className="kss-chapter-dark kss-wave-top mt-3.5 md:mt-6">
      {/* CTA band */}
      <div data-footer-cta className="border-b border-zinc-800">
        <div className="kss-container flex flex-col gap-5 py-8 sm:gap-6 sm:py-12 lg:flex-row lg:items-end lg:justify-between lg:py-16">
          <div className="max-w-xl">
            <p className="kss-eyebrow text-orange-400">
              <span aria-hidden className="h-1.5 w-1.5 bg-orange-500" />
              Konsultasi
            </p>
            <h2 className="mt-3 text-h2 text-balance text-zinc-50">
              Butuh bantuan memilih spesifikasi?
            </h2>
            <p className="mt-2 text-body text-zinc-400">
              Ngobrol dengan teknisi KSS, tanpa harus langsung membeli.
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:flex-nowrap">
            <Link href="/konsultasi" className="kss-btn-dark h-11 flex-1 bg-paper px-4 text-sm text-ink hover:bg-white sm:flex-none sm:px-5">
              Konsultasi budget
              <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
            <a
              href={waUrl(store)}
              target="_blank"
              rel="noopener noreferrer"
              className="kss-btn-inverse h-11 px-4 text-sm sm:px-5"
            >
              <MessageCircle aria-hidden className="h-4 w-4" />
              WhatsApp
            </a>
          </div>
        </div>
      </div>

      {/* Kolom */}
      <div className="kss-container grid grid-cols-1 gap-7 py-8 sm:grid-cols-2 sm:gap-10 sm:py-12 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-4">
          <div className="flex items-center gap-2.5">
            <span className="rounded-sm bg-white p-1">
              <Image
                src="/images/brand/kss-logo-light.png"
                width={28}
                height={28}
                alt=""
                className="h-7 w-7"
              />
            </span>
            <span className="text-[15px] font-bold tracking-[-0.02em] text-zinc-50">
              KSS Komputer
            </span>
          </div>
          <p className="mt-4 max-w-[40ch] text-body-sm text-zinc-400">{footer.description}</p>
          <dl className="mt-6 space-y-3 text-body-sm">
            {contact.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[80px_1fr] gap-3">
                <dt className="kss-label pt-0.5 text-zinc-400">{k}</dt>
                <dd className="text-zinc-200">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="lg:col-span-2">
          <h3 className="kss-label text-zinc-400">Navigasi</h3>
          <ul className="mt-2 grid grid-cols-2 gap-x-4 text-body-sm sm:mt-4 sm:block sm:space-y-2.5">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-zinc-300 transition-colors hover:text-white max-sm:flex max-sm:min-h-11 max-sm:items-center">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h3 className="kss-label text-zinc-400">Distributor</h3>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 border-y border-zinc-900 sm:mt-4 sm:block sm:divide-y sm:divide-zinc-900">
            {footer.distributors.map((d) => (
              <li key={d.name} className="py-2 sm:py-2.5">
                <div className="text-body-sm text-zinc-200">{d.name}</div>
                <div className="text-micro text-zinc-400">{d.brands}</div>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h3 className="kss-label text-zinc-400">Garansi</h3>
          <p className="mt-4 text-body-sm text-zinc-300">{footer.warranty}</p>
          <h3 className="kss-label mt-5 text-zinc-400 sm:mt-8">Pembayaran</h3>
          <p className="mt-3 text-body-sm text-zinc-300">{footer.payment}</p>
          <h3 className="kss-label mt-5 text-zinc-400 sm:mt-8">Pesan lewat</h3>
          <div className="mt-3 flex flex-wrap gap-2" data-footer-order>
            <a href={waUrl(store)} target="_blank" rel="noopener noreferrer" className="kss-btn-inverse h-11 px-4 text-sm">
              <MessageCircle aria-hidden className="h-4 w-4" />
              WhatsApp admin
            </a>
            <a href={TOKOPEDIA_STORE_URL} target="_blank" rel="noopener noreferrer nofollow" className="kss-btn-tokopedia h-11 px-4 text-sm">
              Tokopedia
              <ArrowUpRight aria-hidden className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-zinc-800">
        <div className="kss-container flex flex-col gap-2 py-4 text-micro text-zinc-400 sm:flex-row sm:items-center sm:justify-between">
          <span>© {currentYear} KSS Komputer · Jakarta</span>
          <span>{footer.warrantyShort}</span>
        </div>
      </div>
    </footer>
  );
}
