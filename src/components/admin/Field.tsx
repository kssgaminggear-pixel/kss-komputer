'use client';

import React, { useId } from 'react';

export const CONTROL =
  'w-full rounded-md border border-line bg-white px-3.5 text-base text-ink placeholder:text-zinc-500 focus:border-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink/30 disabled:bg-paper-deep disabled:text-ink-soft sm:text-body';

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  max?: number;
  type?: 'text' | 'date' | 'url';
  placeholder?: string;
  multiline?: boolean;
  disabled?: boolean;
}

export function Field({ label, value, onChange, error, hint, max, type = 'text', placeholder, multiline, disabled }: FieldProps) {
  const id = useId();
  const common = {
    id,
    value,
    placeholder,
    disabled,
    'aria-invalid': Boolean(error),
    'aria-describedby': `${id}-note`,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(event.target.value),
  };
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="kss-field-label">
          {label}
        </label>
        {max !== undefined && (
          <span aria-hidden className={`kss-num text-meta ${value.length > max ? 'text-red-700' : 'text-zinc-500'}`}>
            {value.length}/{max}
          </span>
        )}
      </div>
      {multiline ? (
        <textarea {...common} rows={3} className={`${CONTROL} py-2.5 ${error ? 'border-red-700' : ''}`} />
      ) : (
        <input {...common} type={type} className={`${CONTROL} h-11 ${error ? 'border-red-700' : ''}`} />
      )}
      <p id={`${id}-note`} className={`mt-1 text-meta ${error ? 'font-semibold text-red-700' : 'text-zinc-500'}`}>
        {error ?? hint}
      </p>
    </div>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  options,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: [value: string, label: string][];
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="kss-field-label">
        {label}
      </label>
      <select id={id} value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)} className={`${CONTROL} h-11`}>
        {options.map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}
