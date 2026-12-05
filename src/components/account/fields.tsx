'use client';

import React, { useId } from 'react';
import { Loader2 } from 'lucide-react';

export function Field({ label, hint, ...props }: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="kss-field-label block">
        {label}
      </label>
      <input id={id} className="kss-input h-11" aria-describedby={hint ? `${id}-hint` : undefined} {...props} />
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-meta text-ink-soft">
          {hint}
        </p>
      )}
    </div>
  );
}

export function FormMessage({ error, done }: { error?: string; done?: string }) {
  if (error) {
    return (
      <p role="alert" className="rounded-sm border border-red-700/25 bg-red-50 px-3 py-2 text-body-sm font-semibold text-red-700">
        {error}
      </p>
    );
  }
  if (!done) return null;
  return (
    <p role="status" className="rounded-sm border border-emerald-700/25 bg-emerald-50 px-3 py-2 text-body-sm font-semibold text-emerald-700">
      {done}
    </p>
  );
}

export function SubmitButton({
  pending,
  children,
  className = 'kss-btn-primary h-11 w-full',
}: {
  pending: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending && <Loader2 aria-hidden className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}
