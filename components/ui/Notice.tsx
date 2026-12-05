'use client';

import type { ReactNode } from 'react';

export type NoticeVariant = 'info' | 'success' | 'warning' | 'error';

export type NoticeProps = {
  variant?: NoticeVariant;
  children: ReactNode;
  className?: string;
};

/** A word that starts every notice, so the kind is never shown by colour alone. */
const TITLE: Record<NoticeVariant, string> = {
  info: 'Note.',
  success: 'Done.',
  warning: 'Warning.',
  error: 'Problem.',
};

/** The one place that renders a Notice: black box, white text, yellow bar on the left. */
export function Notice({ variant = 'info', children, className }: NoticeProps) {
  const classes = ['notice', className ?? ''].filter(Boolean).join(' ');

  return (
    <div role="status" aria-live="polite" className={classes}>
      <span className="notice-title">{TITLE[variant]}</span>
      {children}
    </div>
  );
}
