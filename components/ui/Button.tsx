'use client';

import type { ComponentProps } from 'react';

/** danger is the same black look as dark. It stays so existing callers keep working. */
export type ButtonVariant = 'primary' | 'secondary' | 'dark' | 'danger';

export type ButtonProps = ComponentProps<'button'> & {
  /** primary: yellow fill. secondary: white. dark (or danger): ink fill, white text. */
  variant?: ButtonVariant;
  /** Fill the full width of the row. */
  block?: boolean;
  /** The word shown on the button while it is disabled. */
  disabledWord?: string;
};

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: 'btn-primary',
  secondary: '',
  dark: 'btn-dark',
  danger: 'btn-dark',
};

export function Button({
  variant = 'secondary',
  block = false,
  disabledWord = 'Not available',
  type = 'button',
  className,
  disabled,
  children,
  ...rest
}: ButtonProps) {
  const classes = [
    'btn',
    VARIANT_CLASS[variant],
    block ? 'btn-block' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type={type} className={classes} disabled={disabled} {...rest}>
      {children}
      {disabled ? <span className="btn-word">{disabledWord}</span> : null}
    </button>
  );
}
