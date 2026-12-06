import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/content/seo-meta';
import PaketRakitanClient from './PaketRakitanClient';
import { listPackages } from '@/lib/catalog/live';
import { toPaketItem } from '@/lib/catalog/server';
import { getContent } from '@/lib/content/get';
import { PageShell } from '@/components/ui/PageShell';

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata('paket-rakitan', { alternates: { canonical: '/paket-rakitan' } });
}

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
