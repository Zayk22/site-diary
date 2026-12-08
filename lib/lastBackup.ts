// The date of the last backup download. Pure functions: the storage object is
// passed in, so nothing here reads the browser. Never throws.
// The date lives under its own key. It is not part of the backup file.

import { isValidLogDate } from "./date";
import { formatLongDate } from "./dateNames";
import type { TextStorage } from "./storage/textStore";

export const LAST_BACKUP_KEY = "site-diary:last-backup";

export const NO_BACKUP_LINE = "No backup yet. Download one so you do not lose your logs.";

/** A valid YYYY-MM-DD date, or null when nothing valid is stored. Never throws. */
export function readLastBackup(storage: TextStorage | null | undefined): string | null {
  try {
    if (!storage) return null;
    const value = storage.getItem(LAST_BACKUP_KEY);
    return typeof value === "string" && isValidLogDate(value) ? value : null;
  } catch {
    return null;
  }
}

/** Saves the date. Returns false when it is not a valid date or the write fails. Never throws. */
export function writeLastBackup(storage: TextStorage | null | undefined, date: string): boolean {
  try {
    if (!storage || typeof date !== "string" || !isValidLogDate(date)) return false;
    storage.setItem(LAST_BACKUP_KEY, date);
    return true;
  } catch {
    return false;
  }
}

/** "Last backup: Saturday 5 December 2026", or the no-backup line. */
export function lastBackupLine(date: string | null): string {
  if (date === null || !isValidLogDate(date)) return NO_BACKUP_LINE;
  return `Last backup: ${formatLongDate(date)}`;
}
