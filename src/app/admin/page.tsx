import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Calculator, FileText } from 'lucide-react';
import { AdminHeading } from '@/components/admin/AdminPage';
import { ContentCards } from './ContentCards';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { csStatus, syncStatus, type Status } from '@/lib/admin-overview';
import { getStorageStatus } from '@/lib/data/mode';
import { getCsHealth } from '@/lib/cs-health';
import { getMarketplaceEtalase, getMarketplaceMeta, getMarketplaceProducts } from '@/lib/marketplace/server';
import { can, requireAdmin } from '@/lib/dal/admin';
import { listPackages, listServices } from '@/lib/catalog/live';

export const metadata: Metadata = {
  title: 'Dasbor Admin — KSS Komputer',
  robots: { index: false, follow: false },
  alternates: { canonical: '/admin' },
};

const TAG: Record<Status['tone'], string> = {
  ok: 'kss-tag-ok',
  warn: 'kss-tag-warn',
  danger: 'kss-tag-danger',
  neutral: 'kss-tag-neutral',
};

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }) + ' WIB';

/** Dibaca di luar komponen karena waktu sekarang tidak murni; halaman ini dinamis (sesudah cookies). */
function currentSyncStatus(lastSuccessAt: string) {
  return syncStatus(lastSuccessAt, Date.now());
}

function Panel({ title, status, children }: { title: string; status?: Status; children: React.ReactNode }) {
  return (
    <section className="kss-card p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-body font-semibold text-ink">{title}</h2>
        {status && <span className={`kss-tag ${TAG[status.tone]}`}>{status.label}</span>}
      </div>
      <div className="mt-3 text-body-sm text-zinc-700">{children}</div>
      {status && <p className="mt-2 text-body-sm text-zinc-600">{status.hint}</p>}
    </section>
  );
}

function Tool({ href, icon, title, text }: { href: string; icon: React.ReactNode; title: string; text: string }) {
  return (
    <Link href={href} className="kss-card kss-card-hover group flex items-start gap-3 p-5">
      <span aria-hidden className="mt-0.5 text-zinc-700">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-body font-semibold text-ink">
          {title}
          <ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </span>
        <span className="mt-1 block text-body-sm text-zinc-600">{text}</span>
      </span>
    </Link>
  );
}

const STORAGE_LABEL = {
  postgres: 'Database',
  local: 'Lokal di komputer ini',
  demo: 'Mode demo, perubahan bisa hilang',
  off: 'Belum aktif',
} as const;

async function Overview() {
  const user = await requireAdmin();
  const meta = getMarketplaceMeta();
  const sync = currentSyncStatus(meta.lastSuccessAt);
  const cs = csStatus(await getCsHealth());
  const storage = getStorageStatus();
  const [paket, jasa] = await Promise.all([listPackages(), listServices()]);
  const counts = [
    ['Paket rakitan', paket.length],
    ['Layanan jasa', jasa.length],
    ['Produk Toko', getMarketplaceProducts().length],
    ['Etalase', getMarketplaceEtalase().length],
  ] as const;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <AdminHeading title="Dasbor" description={`Halo ${user.name}. Penyimpanan: ${STORAGE_LABEL[storage.mode]}.`} />
        {can(user, 'content.read') && (
          <Link href="/admin/konten/hero" className="kss-btn-primary h-11 w-full px-5 sm:w-auto">
            Ubah hero beranda
            <ArrowRight aria-hidden className="h-4 w-4" />
          </Link>
        )}
      </div>

      {!storage.writable && (
        <div className="mt-4">
          <StorageOffNotice reason="Penyimpanan belum aktif di server ini. Isi situs bisa dilihat, belum bisa diubah." />
        </div>
      )}

      {can(user, 'content.read') && (
        <section aria-label="Konten situs" className="mt-5">
          <ContentCards />
        </section>
      )}

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Panel title="Sinkron Toko" status={sync}>
          <p>
            Terakhir berhasil <span className="font-semibold text-ink">{dateTime(meta.lastSuccessAt)}</span>
            {Number.isFinite(sync.hours) && <> ({sync.hours} jam lalu)</>}.
          </p>
        </Panel>
        <Panel title="CS AI" status={cs}>
          <p>Diperiksa dengan satu pesan uji; hasil sehat disimpan 5 menit.</p>
        </Panel>
        <Panel title="Isi situs">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
            {counts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-meta text-zinc-600">{label}</dt>
                <dd className="kss-num text-body font-semibold text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>

      <h2 className="mt-8 text-body font-semibold text-ink">Alat</h2>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Tool
          href="/admin/pricing"
          icon={<Calculator className="h-5 w-5" />}
          title="Harga paket"
          text="Hitung harga jual dan margin paket. Memakai data part contoh, bukan harga Tokopedia."
        />
        <Tool
          href="/admin/quotes"
          icon={<FileText className="h-5 w-5" />}
          title="Penawaran"
          text="Susun penawaran untuk pelanggan. Memakai data part contoh; jangan dikirim ke pelanggan sebelum harga dicocokkan."
        />
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={null}>
      <Overview />
    </Suspense>
  );
}
