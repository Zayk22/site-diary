// Sender logic. Pure: no React, no direct window or navigator access.
// The caller passes in a navigator-like object and a link opener, so every
// capability check can be tested in node with a fake.

import { buildWhatsAppLink } from '@/lib/whatsapp';

/** The small part of `navigator` the Sender uses. The real Navigator fits this shape. */
export interface NavigatorLike {
  clipboard?: { writeText?: (text: string) => Promise<void> };
  share?: (data: ShareData) => Promise<void>;
  canShare?: (data: ShareData) => boolean;
}

/** Opens a link in a new tab or window. Throws if the browser refuses. */
export type LinkOpener = (url: string) => void;

export const SENDER_MESSAGES = {
  copied: 'The report is copied. You can paste it into a chat.',
  copyManual:
    'This device would not copy the report. Select the text in the box below and copy it by hand.',
  whatsappOpening: 'WhatsApp is opening with the report.',
  whatsappFailed:
    'WhatsApp could not be opened. Press "Copy report" and paste it into a chat.',
  shared: 'The report was shared.',
  shareUnsupported:
    'Sharing with photos does not work on this device. Press "Copy report" instead.',
  shareFailed: 'The report was not shared. Press "Copy report" instead.',
  photosShareAvailable:
    'Send on WhatsApp sends the text only. Use Share with photos to include the photos.',
  photosNotInWhatsApp:
    'Photos are not sent with the WhatsApp message. Send them from your gallery.',
} as const;

// ---- Copy ----

export type CopyResult = { kind: 'copied' } | { kind: 'manual' };

/**
 * Puts the text on the clipboard. If the clipboard is missing or blocked, the
 * result is 'manual': the screen must show the text in a box to copy by hand.
 */
export async function copyReport(nav: NavigatorLike, text: string): Promise<CopyResult> {
  const clipboard = nav.clipboard;
  if (!clipboard || typeof clipboard.writeText !== 'function') return { kind: 'manual' };
  try {
    await clipboard.writeText(text);
    return { kind: 'copied' };
  } catch {
    return { kind: 'manual' };
  }
}

// ---- WhatsApp ----

export type WhatsAppResult = { kind: 'opened'; url: string } | { kind: 'failed' };

/** Opens the WhatsApp link for the text. No other network call is made. */
export function openInWhatsApp(text: string, open: LinkOpener): WhatsAppResult {
  const url = buildWhatsAppLink(text);
  try {
    open(url);
    return { kind: 'opened', url };
  } catch {
    return { kind: 'failed' };
  }
}

// ---- Share ----

export type ShareResult =
  | { kind: 'shared' }
  | { kind: 'cancelled' }
  | { kind: 'unsupported' }
  | { kind: 'failed' };

/**
 * True where the device can share files. `probe` is a list of files to test with:
 * the log's photos, or one small placeholder image when there are none.
 */
export function canShareFiles(nav: NavigatorLike, probe: readonly File[]): boolean {
  if (typeof nav.share !== 'function' || typeof nav.canShare !== 'function') return false;
  try {
    return nav.canShare({ files: [...probe] });
  } catch {
    return false;
  }
}

function errorName(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'name' in error) {
    const name = error.name;
    if (typeof name === 'string') return name;
  }
  return '';
}

/**
 * Shares the text with the photos. With 0 photos the text is shared alone.
 * - The user closing the share sheet gives 'cancelled' (the screen shows nothing).
 * - A device without file sharing gives 'unsupported'.
 * - Any other error gives 'failed'.
 */
export async function shareReport(
  nav: NavigatorLike,
  text: string,
  photos: readonly File[],
): Promise<ShareResult> {
  if (typeof nav.share !== 'function') return { kind: 'unsupported' };

  let data: ShareData;
  if (photos.length === 0) {
    data = { text };
  } else {
    data = { text, files: [...photos] };
    if (!canShareFiles(nav, photos)) return { kind: 'unsupported' };
  }

  try {
    await nav.share(data);
    return { kind: 'shared' };
  } catch (error) {
    return errorName(error) === 'AbortError' ? { kind: 'cancelled' } : { kind: 'failed' };
  }
}
