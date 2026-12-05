import type { Metadata } from 'next';
import { AdminPage } from '@/components/admin/AdminPage';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { getServicesAdmin } from '@/lib/dal/catalog';
import { getSlot } from '@/lib/media/slots';
import { reorderServicesAction } from '../actions';
import { OrderList } from '../OrderList';

export const metadata: Metadata = { title: 'Jasa — Admin KSS', robots: { index: false, follow: false } };

async function List() {
  const { rows, canEdit, reason } = await getServicesAdmin();
  return (
    <>
      {reason && <StorageOffNotice reason={reason} />}
      <OrderList
        label="Urutan jasa"
        base="/admin/katalog/jasa"
        disabled={!canEdit}
        reorder={reorderServicesAction}
        rows={rows.map((row) => ({
          id: row.id,
          slug: row.slug,
          title: row.title,
          note: row.priceFromIdr ? `Mulai Rp ${row.priceFromIdr.toLocaleString('id-ID')}` : 'Tanya harga',
          image: row.body.image?.desktop ?? getSlot(`jasa.${row.slug}`)?.desktop ?? '',
          tag: row.active ? undefined : { text: 'Disembunyikan', tone: 'warn' as const },
        }))}
      />
    </>
  );
}

export default function ServicesAdminPage() {
  return (
    <AdminPage title="Jasa" description="Teks, gambar, biaya jasa, dan urutan layanan.">
      <List />
    </AdminPage>
  );
}
