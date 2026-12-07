import { useEffect, useMemo, useRef } from 'react';
import type { Weather } from '@/lib/types';

/** What the person typed in the Log form, as raw text. Photos are not part of it. */
export interface LogDraft {
  weather: Weather | null;
  /** The raw text in the workers box, so a half-typed "1" is kept exactly. */
  workers: string;
  workDone: string;
  problems: string;
}

/** The in-memory draft store. Nothing here is written to any storage. */
export interface LogDraftStore {
  get: (siteId: string, logDate: string) => LogDraft | undefined;
  /** Stores a draft, or removes it when `draft` is null. */
  set: (siteId: string, logDate: string, draft: LogDraft | null) => void;
  /** The date of the draft that was edited last for this site, or null. */
  lastDate: (siteId: string) => string | null;
}

interface Entry {
  siteId: string;
  logDate: string;
  draft: LogDraft;
}

const keyOf = (siteId: string, logDate: string) => `${siteId}|${logDate}`;

/**
 * Keeps unsaved Log fields in memory while the Log screen is closed.
 * Meant to live in a component that stays mounted (the app shell).
 * Drafts are cleared when the current site changes (picked, deleted) and when a
 * backup is restored (restoreCount changes). A page reload clears them too.
 */
export function useLogDrafts(currentSiteId: string | null, restoreCount: number): LogDraftStore {
  const entries = useRef<Map<string, Entry>>(new Map());
  const last = useRef<{ siteId: string; logDate: string } | null>(null);

  // Keep only drafts of the current site. Runs after any editor cleanup of the same commit.
  useEffect(() => {
    for (const [key, entry] of entries.current) {
      if (entry.siteId !== currentSiteId) entries.current.delete(key);
    }
    if (last.current && last.current.siteId !== currentSiteId) last.current = null;
  }, [currentSiteId]);

  // A restore replaces all data: forget every draft.
  useEffect(() => {
    entries.current.clear();
    last.current = null;
  }, [restoreCount]);

  return useMemo<LogDraftStore>(
    () => ({
      get(siteId, logDate) {
        return entries.current.get(keyOf(siteId, logDate))?.draft;
      },
      set(siteId, logDate, draft) {
        const key = keyOf(siteId, logDate);
        if (draft === null) {
          entries.current.delete(key);
          const l = last.current;
          if (l && l.siteId === siteId && l.logDate === logDate) {
            // Fall back to any other draft of this site.
            last.current = null;
            for (const entry of entries.current.values()) {
              if (entry.siteId === siteId) last.current = { siteId, logDate: entry.logDate };
            }
          }
          return;
        }
        entries.current.set(key, { siteId, logDate, draft: { ...draft } });
        last.current = { siteId, logDate };
      },
      lastDate(siteId) {
        const l = last.current;
        return l && l.siteId === siteId ? l.logDate : null;
      },
    }),
    [],
  );
}
