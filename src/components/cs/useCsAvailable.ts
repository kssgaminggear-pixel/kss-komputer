'use client';

import { useEffect, useState } from 'react';

/** Tombol CS hanya tampil bila server menyatakan chat sudah dikonfigurasi. */
export function useCsAvailable(): boolean {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/cs', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { configured?: boolean } | null) => {
        if (!cancelled) setAvailable(Boolean(data?.configured));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return available;
}
