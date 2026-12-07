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

/** Upload tray: arrow pointing up out of a tray. */
export function UploadIcon() {
  return (
    <Icon>
      <path d="M12 15V3M7 8l5-5 5 5" />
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

/** Sun. */
export function SunIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" />
    </Icon>
  );
}

/** Cloud. */
export function CloudIcon() {
  return (
    <Icon>
      <path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 9.1 4.5 4.5 0 0 0 7 18z" />
    </Icon>
  );
}

/** Cloud with rain. */
export function RainIcon() {
  return (
    <Icon>
      <path d="M7 14h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 5.1 4.5 4.5 0 0 0 7 14z" />
      <path d="M8 17l-1 3.5M12.5 17l-1 3.5M17 17l-1 3.5" />
    </Icon>
  );
}

/** Camera. */
export function CameraIcon() {
  return (
    <Icon>
      <path d="M3 7h4l2-3h6l2 3h4v13H3z" />
      <circle cx="12" cy="13" r="3.5" />
    </Icon>
  );
}

/** Picture frame with a cross: the photo is not there. */
export function MissingPhotoIcon() {
  return (
    <Icon>
      <path d="M3 4h18v16H3z" />
      <path d="M8 9l8 8M16 9l-8 8" />
    </Icon>
  );
}

/** Minus sign. */
export function MinusIcon() {
  return (
    <Icon>
      <path d="M5 12h14" />
    </Icon>
  );
}

/** Plus sign. */
export function PlusIcon() {
  return (
    <Icon>
      <path d="M5 12h14M12 5v14" />
    </Icon>
  );
}

/** Check mark. */
export function CheckIcon() {
  return (
    <Icon>
      <path d="M4 12.5l5 5L20 6.5" />
    </Icon>
  );
}

/** Dash: nothing recorded. */
export function DashIcon() {
  return (
    <Icon>
      <path d="M6 12h12" />
    </Icon>
  );
}

/** Two sheets: copy. */
export function CopyIcon() {
  return (
    <Icon>
      <path d="M8 8h12v13H8z" />
      <path d="M16 8V3H4v13h4" />
    </Icon>
  );
}

/** Arrow leaving a box: open or send. */
export function SendIcon() {
  return (
    <Icon>
      <path d="M10 5H4v15h15v-6" />
      <path d="M13 4h7v7M20 4l-9 9" />
    </Icon>
  );
}

/** Three linked points: share. */
export function ShareIcon() {
  return (
    <Icon>
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <circle cx="18" cy="18" r="2.5" />
      <path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6" />
    </Icon>
  );
}
