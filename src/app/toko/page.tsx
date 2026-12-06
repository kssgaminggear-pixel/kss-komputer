import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/content/seo-meta';
import { TokoView } from '@/components/toko/TokoView';
import { EtalaseCovers } from '@/components/toko/TokoCatalog';
import { getEtalaseCovers } from '@/components/toko/etalase-covers';
import { PageShell } from '@/components/ui/PageShell';

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata('toko', { alternates: { canonical: '/toko' } });
}

export default function TokoPage() {
  return (
    <PageShell>
      <EtalaseCovers covers={getEtalaseCovers()}>
        <TokoView />
      </EtalaseCovers>
    </PageShell>
  );
}
