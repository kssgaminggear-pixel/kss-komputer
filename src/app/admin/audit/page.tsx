import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { AdminPage } from '@/components/admin/AdminPage';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { requireAdmin } from '@/lib/dal/admin';
import { listAudit } from '@/lib/dal/team';
import { getStorageStatus } from '@/lib/data/mode';

export const metadata: Metadata = { title: 'Log audit — Admin KSS', robots: { index: false, follow: false } };

type SearchParams = Promise<{ actor?: string; action?: string; entity?: string; page?: string }>;

const dateFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'medium', timeZone: 'Asia/Jakarta' });
const ENTITIES = ['user', 'order', 'payment', 'invoice', 'ticket', 'quote', 'content', 'media', 'service', 'package', 'settings'];

const short = (value: unknown) => {
  if (value === null || value === undefined) return '';
  const text = JSON.stringify(value);
  return text.length > 140 ? `${text.slice(0, 140)}…` : text;
};

async function Audit({ searchParams }: { searchParams: SearchParams }) {
  if (getStorageStatus().mode === 'off') {
    await requireAdmin(['owner']);
    return <StorageOffNotice reason="Log audit disimpan di database dan belum aktif di server ini." />;
  }
  const params = await searchParams;
  const page = Math.max(Number(params.page) || 1, 1);
  const view = await listAudit({ actorId: params.actor || undefined, action: params.action || undefined, entity: params.entity || undefined, page });
  const pages = Math.max(Math.ceil(view.total / view.pageSize), 1);
  const link = (target: number) => {
    const query = new URLSearchParams({ ...(params.actor && { actor: params.actor }), ...(params.action && { action: params.action }), ...(params.entity && { entity: params.entity }), page: String(target) });
    return `/admin/audit?${query}`;
  };

  return (
    <div className="space-y-4">
      <form method="get" className="flex flex-wrap items-end gap-2 rounded-lg border border-line bg-white p-4">
        <div>
          <label htmlFor="audit-actor" className="kss-field-label block">Pelaku</label>
          <select id="audit-actor" name="actor" defaultValue={params.actor ?? ''} className="kss-input h-10">
            <option value="">Semua</option>
            {view.members.map((member) => (
              <option key={member.id} value={member.id}>{member.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="audit-entity" className="kss-field-label block">Objek</label>
          <select id="audit-entity" name="entity" defaultValue={params.entity ?? ''} className="kss-input h-10">
            <option value="">Semua</option>
            {ENTITIES.map((entity) => (
              <option key={entity} value={entity}>{entity}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="audit-action" className="kss-field-label block">Aksi diawali</label>
          <input id="audit-action" name="action" defaultValue={params.action ?? ''} placeholder="admin." className="kss-input h-10" />
        </div>
        <button type="submit" className="kss-btn-primary h-10">Terapkan</button>
      </form>

      <div className="overflow-x-auto rounded-lg border border-line bg-white">
        <table className="w-full min-w-[44rem] text-left text-body-sm">
          <thead className="border-b border-line text-meta text-ink-soft">
            <tr>
              <th className="px-3 py-2 font-semibold">Waktu</th>
              <th className="px-3 py-2 font-semibold">Pelaku</th>
              <th className="px-3 py-2 font-semibold">Aksi</th>
              <th className="px-3 py-2 font-semibold">Objek</th>
              <th className="px-3 py-2 font-semibold">Perubahan</th>
            </tr>
          </thead>
          <tbody>
            {view.items.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-ink-soft">Belum ada catatan yang cocok.</td>
              </tr>
            )}
            {view.items.map((record) => (
              <tr key={record.id} className="border-b border-line/60 align-top last:border-0">
                <td className="whitespace-nowrap px-3 py-2">{dateFormat.format(record.createdAt)}</td>
                <td className="px-3 py-2">{record.actorName}</td>
                <td className="px-3 py-2 font-semibold">{record.action}</td>
                <td className="px-3 py-2">{record.entity} <span className="text-ink-soft">{record.entityId.slice(0, 8)}</span></td>
                <td className="px-3 py-2 text-meta text-ink-soft">
                  {short(record.before) && <div>sebelum: {short(record.before)}</div>}
                  {short(record.after) && <div>sesudah: {short(record.after)}</div>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <nav aria-label="Halaman" className="flex items-center justify-between text-body-sm">
        <span className="text-ink-soft">{view.total} catatan · halaman {view.page} dari {pages}</span>
        <span className="flex gap-2">
          {view.page > 1 && <Link href={link(view.page - 1)} className="kss-btn-outline h-10">Sebelumnya</Link>}
          {view.page < pages && <Link href={link(view.page + 1)} className="kss-btn-outline h-10">Berikutnya</Link>}
        </span>
      </nav>
    </div>
  );
}

export default function AdminAuditPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AdminPage title="Log audit" description="Siapa mengubah apa dan kapan. Sandi, token, dan rahasia tidak pernah dicatat. Hanya pemilik.">
      <Audit searchParams={searchParams} />
    </AdminPage>
  );
}