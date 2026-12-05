import type { ReactNode } from 'react';

/** 24px, 2.2px stroke, square caps. Hidden from screen readers: a text label always sits beside it. */
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** Document with lines. */
export function LogIcon() {
  return (
    <Icon>
      <path d="M5 3h10l4 4v14H5z" />
      <path d="M15 3v4h4" />
      <path d="M8.5 12h7M8.5 16h7" />
    </Icon>
  );
}

/** Clock. */
export function HistoryIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5.5l3.5 2" />
    </Icon>
  );
}

/** Box. */
export function MaterialsIcon() {
  return (
    <Icon>
      <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" />
      <path d="M4 7.5l8 4.5 8-4.5M12 12v9" />
    </Icon>
  );
}

/** Receipt slip. */
export function ReportIcon() {
  return (
    <Icon>
      <path d="M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21z" />
      <path d="M9 8h6M9 12h6" />
    </Icon>
  );
}

/** Download tray. */
export function DataIcon() {
  return (
    <Icon>
      <path d="M12 3v12M7 10.5l5 5 5-5" />
      <path d="M4 16v5h16v-5" />
    </Icon>
  );
}

/** Chevron pointing down. */
export function ChevronIcon() {
  return (
    <Icon>
      <path d="M6 9l6 6 6-6" />
    </Icon>
  );
}
