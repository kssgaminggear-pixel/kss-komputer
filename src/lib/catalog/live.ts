/**
 * Jasa dan paket publik, termasuk timpaan dari admin. Mode `off` membaca berkas repo
 * langsung (halaman tetap statis seperti sebelumnya). Dasar berkasnya ada di `server-catalog`.
 */
import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { getRepos } from '@/lib/data';
import { getStorageStatus } from '@/lib/data/mode';
import type { PublicService } from '@/lib/data/repos/types';
import type { PublicPrebuiltPCDTO } from '@/lib/sanitizer';
import { getPublicPrebuilts, getPublicServices } from '@/lib/server-catalog';

const off = () => getStorageStatus().mode === 'off';

async function storedServices(): Promise<PublicService[]> {
  'use cache';
  cacheTag('services');
  cacheLife('max');
  return (await getRepos()).services.listPublic();
}

async function storedPackages(): Promise<PublicPrebuiltPCDTO[]> {
  'use cache';
  cacheTag('packages');
  cacheLife('max');
  return (await getRepos()).packages.listPublic();
}

/** Hanya jasa aktif. */
export async function listServices(): Promise<PublicService[]> {
  return off() ? getPublicServices().filter((service) => service.isActive) : storedServices();
}

export async function findService(slug: string): Promise<PublicService | undefined> {
  return (await listServices()).find((service) => service.slug === slug);
}

export async function listPackages(): Promise<PublicPrebuiltPCDTO[]> {
  return off() ? getPublicPrebuilts() : storedPackages();
}

export async function findPackage(slug: string): Promise<PublicPrebuiltPCDTO | undefined> {
  return (await listPackages()).find((pkg) => pkg.slug === slug);
}
