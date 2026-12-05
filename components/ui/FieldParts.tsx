'use client';

import type { ReactNode } from 'react';

/** Ids that link a label, hint and error to one control. */
export type FieldIds = {
  control: string;
  hint: string;
  error: string;
};

export function makeFieldIds(base: string): FieldIds {
  return {
    control: `${base}-control`,
    hint: `${base}-hint`,
    error: `${base}-error`,
  };
}

/** The value for aria-describedby: hint and error, only those that are shown. */
export function describedBy(
  ids: FieldIds,
  hint: string | undefined,
  error: string | undefined,
): string | undefined {
  const parts: string[] = [];
  if (hint) parts.push(ids.hint);
  if (error) parts.push(ids.error);
  return parts.length > 0 ? parts.join(' ') : undefined;
}

type FieldShellProps = {
  ids: FieldIds;
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
};

/** Label above the control, hint and error right next to it. */
export function FieldShell({
  ids,
  label,
  hint,
  error,
  className,
  children,
}: FieldShellProps) {
  return (
    <div className={['field', className ?? ''].filter(Boolean).join(' ')}>
      <label htmlFor={ids.control} className="field-label">
        {label}
      </label>
      {hint ? (
        <p id={ids.hint} className="field-hint">
          {hint}
        </p>
      ) : null}
      {children}
      {error ? (
        <p id={ids.error} className="notice field-error">
          <span className="notice-title">Problem.</span>
          {error}
        </p>
      ) : null}
    </div>
  );
}
