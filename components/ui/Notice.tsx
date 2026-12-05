'use client';

import type { ReactNode } from 'react';

export type NoticeVariant = 'info' | 'success' | 'warning' | 'error';

export type NoticeProps = {
  variant?: NoticeVariant;
  children: ReactNode;
  className?: string;
};

/** A short word before the message, so the kind is never shown by colour alone. */
const TITLE: Record<NoticeVariant, string | null> = {
  info: null,
  success: 'Done.',
  warning: 'Warning.',
  error: 'Problem.',
};

/** The one place that renders a Notice. Screen readers hear it (Requirement 10.8). */
export function Notice({ variant = 'info', children, className }: NoticeProps) {
  const isAlert = variant === 'warning' || variant === 'error';
  const title = TITLE[variant];
  const classes = ['notice', isAlert ? 'alert-box' : '', className ?? '']
    .filter(Boolean)
    .join(' ');

  return (
    <div role="status" aria-live="polite" className={classes}>
      {title ? <span className="notice-title">{title}</span> : null}
      {children}
    </div>
  );
}
