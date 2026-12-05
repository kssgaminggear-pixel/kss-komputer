import type { Metadata } from 'next';
import KonsultasiClient from './KonsultasiClient';
import { listPackages, listServices } from '@/lib/catalog/live';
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

export default async function KonsultasiPage() {
  // Rekomendasi hanya butuh data kartu, kategori, dan total paket.
  const [packages, services] = await Promise.all([listPackages(), listServices()]);
  const prebuilts = packages.map((pkg) => {
    const { priceIdr, ...card } = toPaketItem(pkg);
    return { card, totalBundlePrice: priceIdr };
  });
  return (
    <PageShell>
      <KonsultasiClient prebuilts={prebuilts} services={services} />
    </PageShell>
  );
}
