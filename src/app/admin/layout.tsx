import React from 'react';
import { AdminShell } from '@/components/admin/AdminShell';

/** Hanya kerangka tampilan. Izin diperiksa di DAL pada tiap halaman, aksi, dan route. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
