import type { Metadata } from 'next';
import PaketRakitanClient from './PaketRakitanClient';
import { listPackages } from '@/lib/catalog/live';
import { toPaketItem } from '@/lib/catalog/server';
import { getContent } from '@/lib/content/get';
import { PageShell } from '@/components/ui/PageShell';

export const metadata: Metadata = {
  title: 'Paket PC Rakitan Siap Pakai — KSS Komputer',
  description:
    'Paket PC rakitan KSS Komputer dengan satu harga total, sesuai paket yang dijual di Tokopedia. Sudah termasuk perakitan dan instalasi.',
  alternates: {
    canonical: '/paket-rakitan',
  },
};

export default async function PaketRakitanPage() {
  // Daftar hanya butuh data kartu dan filter; rincian komponen tidak dikirim ke browser.
  // Total paket dikirim sebagai totalBundlePrice; nama field harga eceran khusus data Toko.
  const [list, copy] = await Promise.all([listPackages(), getContent('site.copy')]);
  const packages = list.map((pkg) => {
    const { priceIdr, ...card } = toPaketItem(pkg);
    return { card, totalBundlePrice: priceIdr };
  });
  return (
    <PageShell>
      <PaketRakitanClient packages={packages} title={copy['paket.title']} />
    </PageShell>
  );
}
