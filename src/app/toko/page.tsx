import type { Metadata } from 'next';
import { TokoView } from '@/components/toko/TokoView';
import { EtalaseCovers } from '@/components/toko/TokoCatalog';
import { getEtalaseCovers } from '@/components/toko/etalase-covers';
import { PageShell } from '@/components/ui/PageShell';

export const metadata: Metadata = {
  title: 'Toko KSS Komputer',
  description: 'Produk toko KSS Komputer di Tokopedia yang sudah terjual dan punya rating.',
  alternates: { canonical: '/toko' },
};

export default function TokoPage() {
  return (
    <PageShell>
      <EtalaseCovers covers={getEtalaseCovers()}>
        <TokoView />
      </EtalaseCovers>
    </PageShell>
  );
}
