import type { Metadata } from 'next';
import CekPesananClient from './CekPesananClient';
import { PageShell } from '@/components/ui/PageShell';
import { accountsEnabled } from '@/lib/auth/accounts-enabled';
import { ticketsEnabled } from '@/lib/dal/tickets';

export const metadata: Metadata = {
  title: 'Cek status servis — KSS Komputer',
  // Halaman alat bantu pelanggan, bukan halaman untuk dicari di mesin pencari.
  robots: { index: false, follow: true },
  description: 'Cek status servis atau pengerjaan di KSS Komputer dengan kode servis dan 4 digit akhir nomor WhatsApp.',
  alternates: {
    canonical: '/cek-pesanan',
  },
};

export default function CekPesananPage() {
  return (
    <PageShell>
      <CekPesananClient enabled={ticketsEnabled()} accounts={accountsEnabled()} />
    </PageShell>
  );
}
