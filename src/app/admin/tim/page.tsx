import React from 'react';
import type { Metadata } from 'next';
import { AdminPage } from '@/components/admin/AdminPage';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { requireAdmin } from '@/lib/dal/admin';
import { listTeam, requireOwner } from '@/lib/dal/team';
import { getStorageStatus } from '@/lib/data/mode';
import { TeamPanel } from './TeamPanel';

export const metadata: Metadata = { title: 'Tim — Admin KSS', robots: { index: false, follow: false } };

async function Team() {
  if (getStorageStatus().mode === 'off') {
    await requireAdmin(['owner']);
    return <StorageOffNotice reason="Akun per orang butuh penyimpanan aktif. Di mode ini hanya ada satu sandi bersama." />;
  }
  const owner = await requireOwner();
  const members = await listTeam();
  return <TeamPanel members={members} selfId={owner.id} />;
}

export default function AdminTeamPage() {
  return (
    <AdminPage title="Tim" description="Undang anggota, atur peran, cabut sesi, dan reset sandi atau 2FA. Hanya pemilik.">
      <Team />
    </AdminPage>
  );
}