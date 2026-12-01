import type { Metadata } from 'next';
import PaketRakitanClient from './PaketRakitanClient';
import { getPublicPrebuilts } from '@/lib/server-catalog';
import { toPaketItem } from '@/lib/catalog/server';
import { PageShell } from '@/components/ui/PageShell';

export const metadata: Metadata = {
  title: 'Paket PC Rakitan Siap Pakai — KSS Komputer',
  description:
    'Paket PC rakitan KSS Komputer dengan satu harga total, sesuai paket yang dijual di Tokopedia. Sudah termasuk perakitan dan instalasi.',
  alternates: {
    canonical: '/paket-rakitan',
  },
};

export default function PaketRakitanPage() {
  // Daftar hanya butuh data kartu dan filter; rincian komponen tidak dikirim ke browser.
  // Total paket dikirim sebagai totalBundlePrice; nama field harga eceran khusus data Toko.
  const packages = getPublicPrebuilts().map((pkg) => {
    const { priceIdr, ...card } = toPaketItem(pkg);
    return { card, totalBundlePrice: priceIdr };
  });
  return (
    <PageShell>
      <PaketRakitanClient packages={packages} />
    </PageShell>
  );
}
