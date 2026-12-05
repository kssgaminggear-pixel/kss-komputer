import React from 'react';
import { Plus } from 'lucide-react';
import type { FaqItem } from '@/lib/faq';

/** Tanya jawab yang dilipat; teksnya sama dengan data JSON-LD. */
export function FaqList({ items }: { items: FaqItem[] }) {
  return (
    <div className="space-y-2">
      {items.map((faq) => (
        <details key={faq.q} className="group rounded-md border border-line bg-white px-4">
          <summary className="kss-focusable flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-body font-semibold text-ink [&::-webkit-details-marker]:hidden">
            {faq.q}
            <Plus aria-hidden className="h-4 w-4 shrink-0 transition-transform duration-150 group-open:rotate-45" />
          </summary>
          <p className="pb-4 pr-8 text-body text-zinc-600">{faq.a}</p>
        </details>
      ))}
    </div>
  );
}
