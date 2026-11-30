import type { Metadata } from 'next';
import KonsultasiClient from './KonsultasiClient';
import { getPublicPrebuilts, getPublicServices } from '@/lib/server-catalog';
import { toPaketItem } from '@/lib/catalog/server';
import { PageShell } from '@/components/ui/PageShell';

export const metadata: Metadata = {
  title: 'Konsultasi Rakit & Servis PC Sesuai Budget — KSS Komputer',
  description:
    'Jawab empat pertanyaan: tujuan, budget, kebutuhan, dan preferensi. Lihat rekomendasi terdekat lalu kirim kebutuhan lewat WhatsApp.',
  alternates: {
    canonical: '/konsultasi',
  },
};

export default function KonsultasiPage() {
  // Rekomendasi hanya butuh data kartu, kategori, dan total paket.
  const prebuilts = getPublicPrebuilts().map((pkg) => {
    const { priceIdr, ...card } = toPaketItem(pkg);
    return { card, totalBundlePrice: priceIdr, categoryTag: pkg.categoryTag };
  });
  return (
    <PageShell>
      <KonsultasiClient prebuilts={prebuilts} services={getPublicServices()} />
    </PageShell>
  );
}
