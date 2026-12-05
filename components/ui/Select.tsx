'use client';

import { useId } from 'react';
import type { SelectHTMLAttributes } from 'react';
import { FieldShell, describedBy, makeFieldIds } from './FieldParts';

export type SelectOption = {
  value: string;
  /** Plain words. Weather, Urgency and Status are always shown as text. */
  label: string;
};

export type SelectProps = {
  label: string;
  options: ReadonlyArray<SelectOption>;
  hint?: string;
  error?: string;
  className?: string;
} & Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'className' | 'children'>;

export function Select({
  label,
  options,
  hint,
  error,
  className,
  ...rest
}: SelectProps) {
  const ids = makeFieldIds(useId());

  return (
    <FieldShell
      ids={ids}
      label={label}
      hint={hint}
      error={error}
      className={className}
    >
      <select
        {...rest}
        id={ids.control}
        className="field-control min-h-[56px]"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(ids, hint, error)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}
