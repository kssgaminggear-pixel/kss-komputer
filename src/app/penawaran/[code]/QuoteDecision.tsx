'use client';

import React, { useActionState } from 'react';
import Link from 'next/link';
import { Check, X } from 'lucide-react';
import { FormMessage } from '@/components/account/fields';
import type { FormState } from '@/components/account/types';
import { acceptQuoteAction, rejectQuoteAction } from './actions';

const EMPTY: FormState = {};

export function QuoteDecision({ code, needsLogin, signedIn, wrongAccount }: { code: string; needsLogin: boolean; signedIn: boolean; wrongAccount: boolean }) {
  const [accepted, accept, accepting] = useActionState(acceptQuoteAction, EMPTY);
  const [rejected, reject, rejecting] = useActionState(rejectQuoteAction, EMPTY);
  const busy = accepting || rejecting;
  const loginHref = `/akun/masuk?next=${encodeURIComponent(`/penawaran/${code}`)}`;

  return (
    <div className="space-y-3" data-quote-decision>
      <FormMessage error={accepted.error ?? rejected.error} done={accepted.done ?? rejected.done} />
      {!accepted.done && !rejected.done && (
        <div className="flex flex-wrap gap-2">
          {needsLogin && !signedIn ? (
            <Link href={loginHref} className="kss-btn-primary h-11 flex-1 sm:flex-none">
              <Check aria-hidden className="h-4 w-4" />
              Masuk untuk menyetujui
            </Link>
          ) : wrongAccount ? (
            <p className="text-body-sm text-ink-soft">Penawaran ini dibuat untuk akun lain. Keluar lalu masuk dengan akun yang sesuai.</p>
          ) : (
            <form action={accept} className="flex-1 sm:flex-none">
              <input type="hidden" name="code" value={code} />
              <button type="submit" disabled={busy} className="kss-btn-primary h-11 w-full">
                <Check aria-hidden className="h-4 w-4" />
                Setujui
              </button>
            </form>
          )}
          <form action={reject} className="flex-1 sm:flex-none">
            <input type="hidden" name="code" value={code} />
            <button type="submit" disabled={busy} className="kss-btn-outline h-11 w-full">
              <X aria-hidden className="h-4 w-4" />
              Tolak
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
