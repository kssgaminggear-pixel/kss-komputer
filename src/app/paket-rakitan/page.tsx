import type { Metadata } from 'next';
import PaketRakitanClient from './PaketRakitanClient';
import { getPublicPrebuilts } from '@/lib/server-catalog';
import { toPaketItem } from '@/lib/catalog/server';
import { PageShell } from '@/components/ui/PageShell';

export const metadata: Metadata = {
  title: 'Paket PC Rakitan Siap Pakai — KSS Komputer',
  description:
    'Paket PC gaming, workstation, office, dan AI dengan satu harga total. Sudah dirakit, cable management, dan stress test di KSS Komputer.',
  alternates: {
    canonical: '/paket-rakitan',
  },
};

export default function PaketRakitanPage() {
  // Daftar hanya butuh data kartu dan filter; rincian komponen tidak dikirim ke browser.
  // Total paket dikirim sebagai totalBundlePrice; nama field harga eceran khusus data Toko.
  const packages = getPublicPrebuilts().map((pkg) => {
    const { priceIdr, ...card } = toPaketItem(pkg);
    return { card, totalBundlePrice: priceIdr, platform: pkg.platform, categoryTag: pkg.categoryTag };
  });
  return (
    <PageShell>
      <PaketRakitanClient packages={packages} />
    </PageShell>
  );
}
