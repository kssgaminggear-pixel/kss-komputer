'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';

export function AdminLogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
      router.replace('/admin/login');
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className="ml-auto inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-line bg-white px-4 text-body-sm font-semibold text-ink transition-colors hover:border-ink disabled:opacity-50"
    >
      <LogOut aria-hidden className="h-4 w-4" />
      {loading ? 'Keluar…' : 'Keluar'}
    </button>
  );
}
