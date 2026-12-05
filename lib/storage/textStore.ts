// Text_Store: reads and writes the text data in localStorage.
// Imports nothing from the interface layer. The storage object can be passed
// in, so tests can use an in-memory stand-in.

import { decodeExportFile, encodeExportFile } from "../exportFile";
import type { AppData } from "../types";

export const STORAGE_KEY = "site-diary:data";

/** The part of localStorage that the Text_Store uses. */
export interface TextStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function emptyAppData(): AppData {
  return { sites: [], dailyLogs: [], materialRequests: [], currentSiteId: null };
}

/** The browser's localStorage, or null when it cannot be used. */
function defaultStorage(): TextStorage | null {
  try {
    const store = (globalThis as { localStorage?: TextStorage }).localStorage;
    return store ?? null;
  } catch {
    return null;
  }
}

/**
 * Reads the saved data. Never throws.
 * Missing data gives empty data. Unreadable data gives empty data with
 * corrupted: true. The stored text is never changed here.
 */
export function loadAppData(
  storage: TextStorage | null = defaultStorage(),
): { data: AppData; corrupted: boolean } {
  if (!storage) return { data: emptyAppData(), corrupted: true };

  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return { data: emptyAppData(), corrupted: true };
  }
  if (raw === null) return { data: emptyAppData(), corrupted: false };

  const decoded = decodeExportFile(raw);
  if (!decoded.ok) return { data: emptyAppData(), corrupted: true };

  // The saved text also holds the current site. A missing or unknown id gives null.
  let currentSiteId: string | null = null;
  try {
    const id = (JSON.parse(raw) as { currentSiteId?: unknown }).currentSiteId;
    if (typeof id === "string" && decoded.data.sites.some((s) => s.id === id)) {
      currentSiteId = id;
    }
  } catch {
    // Cannot happen: decodeExportFile already parsed this text.
  }

  return {
    data: {
      sites: decoded.data.sites,
      dailyLogs: decoded.data.dailyLogs,
      materialRequests: decoded.data.materialRequests,
      currentSiteId,
    },
    corrupted: false,
  };
}

/** Saves the data. Returns a reason in plain words if it could not be saved. */
export function saveAppData(
  data: AppData,
  storage: TextStorage | null = defaultStorage(),
): { ok: true } | { ok: false; reason: string } {
  if (!storage) {
    return { ok: false, reason: "This device does not allow saving data in the browser." };
  }
  try {
    const file = JSON.parse(encodeExportFile(data)) as Record<string, unknown>;
    storage.setItem(STORAGE_KEY, JSON.stringify({ ...file, currentSiteId: data.currentSiteId }));
    return { ok: true };
  } catch {
    return {
      ok: false,
      reason: "The browser would not save the data. Its storage may be full or turned off.",
    };
  }
}

/** JSON text of all text data. No photos. */
export function exportAppData(data: AppData): string {
  return encodeExportFile(data);
}

/**
 * Checks an Export_File text. Changes no stored data.
 * The first site in the file becomes the current site.
 */
export function importAppData(
  json: string,
): { ok: true; data: AppData } | { ok: false; reason: string } {
  const decoded = decodeExportFile(json);
  if (!decoded.ok) return decoded;
  return {
    ok: true,
    data: {
      sites: decoded.data.sites,
      dailyLogs: decoded.data.dailyLogs,
      materialRequests: decoded.data.materialRequests,
      currentSiteId: decoded.data.sites[0]?.id ?? null,
    },
  };
}
