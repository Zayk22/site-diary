'use client';

import type { ComponentProps } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'danger';

export type ButtonProps = ComponentProps<'button'> & {
  /** primary: yellow fill. secondary: plain. danger: black fill, for deletes. */
  variant?: ButtonVariant;
  /** Fill the full width of the row. */
  block?: boolean;
};

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: 'btn-primary',
  secondary: '',
  danger: 'btn-danger',
};

export function Button({
  variant = 'secondary',
  block = false,
  type = 'button',
  className,
  children,
  ...rest
}: ButtonProps) {
  const classes = [
    'btn',
    'min-h-[56px] min-w-[56px]',
    VARIANT_CLASS[variant],
    block ? 'btn-block' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
}
