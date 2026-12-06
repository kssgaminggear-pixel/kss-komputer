import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { AdminPage } from '@/components/admin/AdminPage';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { EmptyState } from '@/components/ui/EmptyState';
import { accountsEnabled } from '@/lib/auth/accounts-enabled';
import { can, requireAdmin } from '@/lib/dal/admin';
import { listCustomersForAdmin } from '@/lib/dal/tickets';
import { ResetLinkForm } from './ResetLinkForm';

export const metadata: Metadata = { title: 'Pelanggan — Admin KSS', robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ q?: string; hal?: string }> };

const date = (value: Date) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' }).format(value);

async function Customers({ searchParams }: Props) {
  const user = await requireAdmin();
  if (!can(user, 'customers.read')) return null;
  if (!accountsEnabled()) return <StorageOffNotice reason="Akun pelanggan belum aktif di server ini." />;
  const params = await searchParams;
  const q = (params.q ?? '').trim().slice(0, 80);
  const result = await listCustomersForAdmin(q, Number(params.hal) || 1);
  const pages = Math.max(1, Math.ceil(result.total / result.pageSize));
  const query = (page: number) => `/admin/pelanggan?${new URLSearchParams({ ...(q ? { q } : {}), hal: String(page) })}`;

  return (
    <div className="space-y-6">
      {can(user, 'customers.contact') ? (
        <ResetLinkForm />
      ) : (
        <p role="note" className="text-body-sm text-ink-soft">
          Peran Anda melihat nama dan 4 digit akhir nomor saja. Kontak lengkap hanya untuk pemilik dan staf.
        </p>
      )}
      <section aria-label="Daftar pelanggan">
        <form action="/admin/pelanggan" className="mb-3 flex max-w-md gap-2">
          <label htmlFor="customer-q" className="sr-only">
            Cari nama
          </label>
          <input id="customer-q" name="q" defaultValue={q} placeholder="Cari nama pelanggan" className="kss-input h-11 flex-1" />
          <button type="submit" className="kss-btn-outline h-11 px-4">
            Cari
          </button>
        </form>
        {result.items.length === 0 ? (
          <EmptyState title="Belum ada pelanggan" description="Akun yang mendaftar di situs muncul di sini." />
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-white">
            {result.items.map((customer) => (
              <li key={customer.id} className="p-4 text-body-sm">
                <p className="font-semibold text-ink">{customer.name}</p>
                <p className="kss-num text-ink-soft">
                  {[customer.phone, customer.email].filter(Boolean).join(' · ') || 'Tanpa kontak'} · Bergabung {date(customer.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        )}
        {pages > 1 && (
          <p className="mt-3 flex items-center gap-3 text-body-sm">
            {result.page > 1 && (
              <Link href={query(result.page - 1)} className="kss-link">
                Sebelumnya
              </Link>
            )}
            <span className="kss-num">
              {result.page}/{pages}
            </span>
            {result.page < pages && (
              <Link href={query(result.page + 1)} className="kss-link">
                Berikutnya
              </Link>
            )}
          </p>
        )}
      </section>
    </div>
  );
}

export default function AdminCustomersPage(props: Props) {
  return (
    <AdminPage title="Pelanggan" description="Daftar akun pelanggan dan tautan atur sandi untuk yang lupa, dikirim lewat WhatsApp.">
      <Customers {...props} />
    </AdminPage>
  );
}
