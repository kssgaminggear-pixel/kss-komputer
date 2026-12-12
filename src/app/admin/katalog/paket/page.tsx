import type { Metadata } from 'next';
import { AdminPage } from '@/components/admin/AdminPage';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { getPackagesAdmin } from '@/lib/dal/catalog';
import { USE_CASE_LABEL } from '@/lib/catalog/use-case';
import { getPackageImage } from '@/lib/package-images';
import { reorderPackagesAction } from '../actions';
import { OrderList } from '../OrderList';

export const metadata: Metadata = { title: 'Paket — Admin KSS', robots: { index: false, follow: false } };

async function List() {
  const { rows, canEdit, reason } = await getPackagesAdmin();
  return (
    <>
      {reason && <StorageOffNotice reason={reason} />}
      <OrderList
        label="Urutan paket"
        base="/admin/katalog/paket"
        disabled={!canEdit}
        reorder={reorderPackagesAction}
        rows={rows.map(({ base, overlay, useCases, useCaseSource }) => ({
          id: base.slug,
          slug: base.slug,
          title: overlay?.title ?? base.name,
          note: `Total Rp ${(overlay?.priceOverrideIdr ?? base.totalBundlePrice).toLocaleString('id-ID')} · ${useCases.length ? useCases.map(USE_CASE_LABEL).join(', ') + (useCaseSource === 'admin' ? ' (manual)' : '') : 'tanpa jenis'}`,
          image: overlay?.gallery?.[0] ?? getPackageImage(base.slug) ?? '',
          tag: overlay?.hidden
            ? { text: 'Disembunyikan', tone: 'warn' as const }
            : useCases.length === 0
              ? { text: 'Tanpa jenis', tone: 'warn' as const }
              : overlay?.priceOverrideIdr
              ? { text: 'Harga manual', tone: 'neutral' as const }
              : undefined,
        }))}
      />
    </>
  );
}

export default function PackagesAdminPage() {
  return (
    <AdminPage title="Paket" description="Teks, foto, jenis PC, unggulan, urutan, dan harga total. Paket unggulan selalu tampil lebih dulu di Beranda dan Toko.">
      <List />
    </AdminPage>
  );
}
