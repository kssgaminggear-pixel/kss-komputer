import React, { Suspense } from 'react';
import Image from 'next/image';
import { MessageCircle, Store } from 'lucide-react';
import { PageShell } from '@/components/ui/PageShell';
import { accountsEnabled } from '@/lib/auth/accounts-enabled';
import { waUrl } from '@/lib/contact';
import { getContent } from '@/lib/content/get';
import { getPackageImage } from '@/lib/package-images';

const UNITS = ['kss-paket-silver', 'kss-pc-i7-14700kf-rtx-5060-ti', 'kss-pc-i9-14900k-rtx-5070'];

/** Foto unit paket asli (tanpa teks promo) di panggung gelap. */
export function Visual() {
  return (
    <div className="grid grid-cols-3 items-center gap-2 rounded-lg bg-block-ink p-3 sm:p-4">
      {UNITS.map((slug) => (
        <span key={slug} className="relative block aspect-[4/5] overflow-hidden rounded-sm">
          <Image src={getPackageImage(slug)!} alt="Unit PC rakitan KSS Komputer" fill sizes="180px" className="object-cover" loading="eager" />
        </span>
      ))}
    </div>
  );
}

/** Mode `off` atau akun belum dibuka: jalur WhatsApp dan Tokopedia tetap jalan. */
async function ComingSoon({ title }: { title: string }) {
  const contact = await getContent('site.contact');
  return (
    <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2 md:items-center">
      <Visual />
      <div>
        <h1 className="font-display text-h2 font-extrabold tracking-tight text-ink">{title}</h1>
        <p className="mt-2 text-body-sm text-ink-soft">Sementara ini pesan lewat WhatsApp atau Tokopedia.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={waUrl(contact)} target="_blank" rel="noopener noreferrer" className="kss-btn-wa">
            <MessageCircle aria-hidden className="h-4 w-4" />
            WhatsApp
          </a>
          <a href={contact.tokopediaUrl} target="_blank" rel="noopener noreferrer" className="kss-btn-tokopedia">
            <Store aria-hidden className="h-4 w-4" />
            Tokopedia
          </a>
        </div>
      </div>
    </div>
  );
}

/** Anak hanya dijalankan bila akun aktif, di dalam Suspense karena membaca permintaan. */
export function AccountPage({ children, offTitle = 'Akun segera hadir' }: { children: React.ReactNode; offTitle?: string }) {
  return (
    <PageShell>
      <div className="kss-container py-6 lg:py-10">
        {accountsEnabled() ? (
          <Suspense fallback={<div role="status" className="h-96 animate-pulse rounded-lg bg-paper-deep text-transparent">Memuat</div>}>
            {children}
          </Suspense>
        ) : (
          <ComingSoon title={offTitle} />
        )}
      </div>
    </PageShell>
  );
}

/** Tata letak formulir masuk/daftar: gambar dan panel formulir. */
export function AuthPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-4xl gap-5 md:grid-cols-2 md:items-start">
      <Visual />
      <section className="rounded-lg border border-line bg-white p-5 sm:p-6">
        <h1 className="mb-4 font-display text-h2 font-extrabold tracking-tight text-ink">{title}</h1>
        {children}
      </section>
    </div>
  );
}
