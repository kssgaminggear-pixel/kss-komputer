import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { listOrdersForAdmin } from '@/lib/dal/sales';
import { listTicketsForAdmin } from '@/lib/dal/tickets';
import type { AdminUser } from '@/lib/dal/admin';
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

/** Antrean yang menunggu admin. Gagal dibaca (mis. penyimpanan mati) berarti kotak tidak ditampilkan. */
async function NeedsAction({ user }: { user: AdminUser }) {
  const queue: { label: string; href: string; count: number }[] = [];
  try {
    if (can(user, 'sales.read')) {
      const [ongkir, cekBayar, dibayar] = await Promise.all([
        listOrdersForAdmin('awaiting_shipping_quote'),
        listOrdersForAdmin('payment_review'),
        listOrdersForAdmin('paid'),
      ]);
      queue.push(
        { label: 'Pesanan menunggu ongkir', href: '/admin/pesanan?status=awaiting_shipping_quote', count: ongkir.total },
        { label: 'Bukti bayar perlu dicek', href: '/admin/pembayaran', count: cekBayar.total },
        { label: 'Pesanan dibayar, siap diproses', href: '/admin/pesanan?status=paid', count: dibayar.total }
      );
    }
    if (can(user, 'tickets.read')) {
      const [masuk, setuju, siap] = await Promise.all([
        listTicketsForAdmin('received'),
        listTicketsForAdmin('awaiting_approval'),
        listTicketsForAdmin('ready'),
      ]);
      queue.push(
        { label: 'Servis baru masuk', href: '/admin/servis?tahap=received', count: masuk.total },
        { label: 'Servis menunggu persetujuan', href: '/admin/servis?tahap=awaiting_approval', count: setuju.total },
        { label: 'Servis siap diambil', href: '/admin/servis?tahap=ready', count: siap.total }
      );
    }
  } catch {
    return null;
  }
  if (queue.length === 0) return null;
  const open = queue.filter((item) => item.count > 0);

  return (
    <section aria-labelledby="perlu-tindakan" className="kss-card mt-5 p-5" data-needs-action>
      <div className="flex items-center justify-between gap-3">
        <h2 id="perlu-tindakan" className="text-body font-semibold text-ink">Perlu tindakan</h2>
        <span className={`kss-tag ${open.length ? 'kss-tag-warn' : 'kss-tag-ok'}`}>
          {open.length ? `${open.reduce((sum, item) => sum + item.count, 0)} menunggu` : 'Semua beres'}
        </span>
      </div>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {queue.map((item) => (
          <li key={item.label}>
            <Link
              href={item.href}
              className={`flex min-h-14 items-center justify-between gap-3 rounded-lg border px-4 py-2 transition-colors hover:border-ink ${
                item.count > 0 ? 'border-line bg-white' : 'border-line-soft bg-paper text-zinc-500'
              }`}
            >
              <span className="text-body-sm font-medium">{item.label}</span>
              <span className="flex items-center gap-1">
                <span className={`kss-num text-title ${item.count > 0 ? 'text-ink' : 'text-zinc-400'}`}>{item.count}</span>
                <ChevronRight aria-hidden className="h-4 w-4 text-zinc-400" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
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

      {storage.mode !== 'off' && <NeedsAction user={user} />}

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
