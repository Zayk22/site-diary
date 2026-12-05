'use client';

import { useId } from 'react';
import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { FieldShell, describedBy, makeFieldIds } from './FieldParts';

type CommonProps = {
  /** Visible label, always shown above the field. */
  label: string;
  /** Short help text under the label. */
  hint?: string;
  /** Error text. Shown next to the field and linked to it. */
  error?: string;
  className?: string;
};

type SingleLineProps = CommonProps & {
  multiline?: false;
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'>;

type MultiLineProps = CommonProps & {
  multiline: true;
} & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id' | 'className'>;

export type TextFieldProps = SingleLineProps | MultiLineProps;

export function TextField(props: TextFieldProps) {
  const ids = makeFieldIds(useId());

  if (props.multiline) {
    const { label, hint, error, className, multiline, rows, ...rest } = props;
    void multiline;
    return (
      <FieldShell
        ids={ids}
        label={label}
        hint={hint}
        error={error}
        className={className}
      >
        <textarea
          rows={rows ?? 4}
          {...rest}
          id={ids.control}
          className="field-control min-h-[56px]"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(ids, hint, error)}
        />
      </FieldShell>
    );
  }

  const { label, hint, error, className, multiline, type, ...rest } = props;
  void multiline;
  return (
    <FieldShell
      ids={ids}
      label={label}
      hint={hint}
      error={error}
      className={className}
    >
      <input
        type={type ?? 'text'}
        {...rest}
        id={ids.control}
        className="field-control min-h-[56px]"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(ids, hint, error)}
      />
    </FieldShell>
  );
}
