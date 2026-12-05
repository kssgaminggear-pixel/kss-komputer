/** Data jasa dan paket untuk admin: sesi dan izin diperiksa di sini. */
import 'server-only';
import { connection } from 'next/server';
import { getRepos } from '@/lib/data';
import type { AdminPackage, AdminService } from '@/lib/data/repos/types';
import { readOnlyReason, requireContentReader } from './content';

export interface CatalogAdminData<T> {
  rows: T[];
  canEdit: boolean;
  reason?: string;
}

async function load<T>(read: () => Promise<T[]>): Promise<CatalogAdminData<T>> {
  const user = await requireContentReader();
  await connection();
  const reason = readOnlyReason(user);
  return { rows: await read(), canEdit: !reason, reason };
}

export const getServicesAdmin = () => load<AdminService>(async () => (await getRepos()).services.listAdmin());
export const getPackagesAdmin = () => load<AdminPackage>(async () => (await getRepos()).packages.listAdmin());
