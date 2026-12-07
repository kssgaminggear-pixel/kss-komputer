'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** Memuat ulang data server tiap 5 detik, maksimal 2 menit; status tetap dibaca dari database. */
export function AutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    let runs = 0;
    const timer = setInterval(() => {
      runs += 1;
      router.refresh();
      if (runs >= 24) clearInterval(timer);
    }, 5000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
