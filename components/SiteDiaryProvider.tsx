'use client';

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { TapeStrip } from '@/components/TapeStrip';
import type { NoticeVariant } from '@/components/ui/Notice';
import {
  addMaterialRequest as addMaterialRequestData,
  addSite as addSiteData,
  changeLogDate as changeLogDateData,
  deleteLog as deleteLogData,
  deleteMaterialRequest as deleteMaterialRequestData,
  deleteSite as deleteSiteData,
  renameSite as renameSiteData,
  saveLog as saveLogData,
  setCurrentSite,
  updateMaterialRequest as updateMaterialRequestData,
} from '@/lib/appData';
import { isValidLogDate, todayLocal } from '@/lib/date';
import type { LogDate } from '@/lib/date';
import { addSampleData } from '@/lib/sample';
import { deletePhoto, isIndexedDbAvailable } from '@/lib/storage/photoStore';
import { loadAppData, saveAppData } from '@/lib/storage/textStore';
import type {
  AppData,
  DailyLog,
  RequestStatus,
  Unit,
  Urgency,
  Weather,
} from '@/lib/types';
import {
  validateItemName,
  validateQuantity,
  validateSiteName,
  validateWorkDone,
  validateWorkersPresent,
} from '@/lib/validation';

// ---- Public types ----------------------------------------------------------

export interface AppNotice {
  variant: NoticeVariant;
  text: string;
}

/** Which form field an error belongs to, so a screen can show it next to the field. */
export type OpField = 'name' | 'workDone' | 'workers' | 'date' | 'itemName' | 'quantity';

export type OpResult = { ok: true } | { ok: false; error: string; field?: OpField };

export interface SaveLogInput {
  /** Used only when no log exists yet for this site and date. */
  id?: string;
  siteId: string;
  logDate: string;
  weather: Weather | null;
  /** Text from the form. Empty means "not given". */
  workersPresent: string;
  workDone: string;
  problems: string;
  photoIds: string[];
}

export interface AddRequestInput {
  siteId: string;
  itemName: string;
  quantity: string | number;
  unit: Unit;
  urgency: Urgency;
}

export interface RequestChanges {
  itemName?: string;
  quantity?: string | number;
  unit?: Unit;
  urgency?: Urgency;
  status?: RequestStatus;
}

export interface SiteDiaryContextValue {
  data: AppData;
  notice: AppNotice | null;
  /** Stored text data could not be read at start. Cleared after a successful save. */
  corrupted: boolean;
  indexedDbAvailable: boolean;
  /** Plain-words reason of the last failed save, or null. The change stays in memory. */
  saveError: string | null;
  /** Goes up by one each time a restore replaces all data. Screens use it to drop in-memory drafts. */
  restoreCount: number;

  showNotice: (notice: AppNotice) => void;
  clearNotice: () => void;

  addSite: (input: { name: string; location: string }) => OpResult;
  renameSite: (siteId: string, input: { name: string; location: string }) => OpResult;
  deleteSite: (siteId: string) => OpResult;
  selectSite: (siteId: string | null) => OpResult;

  saveLog: (input: SaveLogInput) => OpResult;
  changeLogDate: (logId: string, newDate: string) => OpResult;
  deleteLog: (logId: string) => OpResult;

  addMaterialRequest: (input: AddRequestInput) => OpResult;
  /** Also used to mark a request delivered: updateMaterialRequest(id, { status: 'delivered' }). */
  updateMaterialRequest: (requestId: string, changes: RequestChanges) => OpResult;
  deleteMaterialRequest: (requestId: string) => OpResult;

  loadSample: () => OpResult;

  /**
   * Replaces all text data with data that was already checked (for a restore).
   * The data stays in memory even if saving fails; the error says why.
   */
  replaceAllData: (next: AppData) => OpResult;
}

const SiteDiaryContext = createContext<SiteDiaryContextValue | null>(null);

export function useSiteDiary(): SiteDiaryContextValue {
  const value = useContext(SiteDiaryContext);
  if (!value) {
    throw new Error('useSiteDiary must be used inside <SiteDiaryProvider>.');
  }
  return value;
}

// ---- Helpers ---------------------------------------------------------------

const OK: OpResult = { ok: true };

function fail(error: string, field?: OpField): OpResult {
  return field ? { ok: false, error, field } : { ok: false, error };
}

/** A new id. crypto.randomUUID where it exists, a random text otherwise. */
function newId(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c && typeof c.randomUUID === 'function') {
    try {
      return c.randomUUID();
    } catch {
      // Fall through to the simple id.
    }
  }
  const random = Math.random().toString(36).slice(2, 12);
  return `id-${Date.now().toString(36)}-${random}`;
}

const EMPTY: AppData = { sites: [], dailyLogs: [], materialRequests: [], currentSiteId: null };

const PHOTO_DELETE_FAILED =
  'Some photos could not be deleted from this device. The text was deleted.';

// ---- Loading view ----------------------------------------------------------

/**
 * Shown until the saved data is read. It is also what the static HTML holds, so it needs
 * no data and no script: the black header with only "Site Diary", the tape strip, and a
 * plain message. No spinner and no animation.
 */
function LoadingScreen() {
  return (
    <>
      <div className="app-chrome">
        <header className="app-header on-dark">
          <div className="app-header-inner">
            <div className="app-header-top loading-header-top">
              <span className="app-brand">
                {/* Plain img: the site is a static export, so next/image is not used. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo-mark.svg" width={32} height={32} alt="" />
                <span>Site Diary</span>
              </span>
            </div>
          </div>
        </header>
        <TapeStrip />
      </div>
      <div className="page loading-page">
        <p role="status" aria-live="polite" className="loading-box">
          Loading your site diary...
        </p>
      </div>
    </>
  );
}

// ---- Provider --------------------------------------------------------------

export function SiteDiaryProvider({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [data, setData] = useState<AppData>(EMPTY);
  const [notice, setNotice] = useState<AppNotice | null>(null);
  const [corrupted, setCorrupted] = useState(false);
  const [indexedDbAvailable, setIndexedDbAvailable] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [restoreCount, setRestoreCount] = useState(0);

  // Always holds the newest data, so two operations in one event see each other.
  const dataRef = useRef<AppData>(EMPTY);

  // Load once on mount. Nothing browser-only runs during the static render.
  useEffect(() => {
    const result = loadAppData();
    dataRef.current = result.data;
    setData(result.data);
    setCorrupted(result.corrupted);
    setIndexedDbAvailable(isIndexedDbAvailable());
    setLoaded(true);
  }, []);

  const ops = useMemo<Omit<
    SiteDiaryContextValue,
    'data' | 'notice' | 'corrupted' | 'indexedDbAvailable' | 'saveError' | 'restoreCount'
  >>(() => {
    /** Keeps the change in memory, then saves. A failed save is shown, never hidden. */
    function commit(next: AppData): void {
      dataRef.current = next;
      setData(next);
      const saved = saveAppData(next);
      if (saved.ok) {
        setSaveError(null);
        setCorrupted(false);
      } else {
        setSaveError(saved.reason);
      }
    }

    /** Deletes photo files after the text is gone. A failure only shows a Notice. */
    function removePhotos(photoIds: string[]): void {
      if (photoIds.length === 0) return;
      void Promise.allSettled(photoIds.map((id) => deletePhoto(id))).then((results) => {
        if (results.some((r) => r.status === 'rejected')) {
          setNotice({ variant: 'warning', text: PHOTO_DELETE_FAILED });
        }
      });
    }

    return {
      showNotice: (n) => setNotice(n),
      clearNotice: () => setNotice(null),

      // ---- Sites ----
      addSite({ name, location }) {
        const checked = validateSiteName(name);
        if (!checked.ok) return fail(checked.message, 'name');
        const current = dataRef.current;
        const id = newId();
        let next = addSiteData(current, { id, name: checked.value, location: location.trim() });
        if (current.currentSiteId === null) next = setCurrentSite(next, id);
        commit(next);
        return OK;
      },

      renameSite(siteId, { name, location }) {
        const checked = validateSiteName(name);
        if (!checked.ok) return fail(checked.message, 'name');
        commit(renameSiteData(dataRef.current, siteId, { name: checked.value, location: location.trim() }));
        return OK;
      },

      deleteSite(siteId) {
        const current = dataRef.current;
        const photoIds = current.dailyLogs
          .filter((log) => log.siteId === siteId)
          .flatMap((log) => log.photoIds);
        commit(deleteSiteData(current, siteId));
        removePhotos(photoIds);
        return OK;
      },

      selectSite(siteId) {
        const current = dataRef.current;
        if (siteId !== null && !current.sites.some((s) => s.id === siteId)) {
          return fail('That site was not found.');
        }
        commit(setCurrentSite(current, siteId));
        return OK;
      },

      // ---- Logs ----
      saveLog(input) {
        if (!isValidLogDate(input.logDate)) {
          return fail('Please enter a valid date, like 2025-03-21.', 'date');
        }
        const work = validateWorkDone(input.workDone);
        if (!work.ok) return fail(work.message, 'workDone');

        let workers: number | null = null;
        if (input.workersPresent.trim() !== '') {
          const checked = validateWorkersPresent(input.workersPresent);
          if (!checked.ok) return fail(checked.message, 'workers');
          workers = checked.value;
        }

        const current = dataRef.current;
        const existing = current.dailyLogs.find(
          (l) => l.siteId === input.siteId && l.logDate === input.logDate,
        );
        const log: DailyLog = {
          id: existing?.id ?? input.id ?? newId(),
          siteId: input.siteId,
          logDate: input.logDate as LogDate,
          weather: input.weather,
          workersPresent: workers,
          workDone: work.value,
          problems: input.problems.trim(),
          photoIds: [...input.photoIds],
        };
        commit(saveLogData(current, log));
        return OK;
      },

      changeLogDate(logId, newDate) {
        if (!isValidLogDate(newDate)) {
          return fail('Please enter a valid date, like 2025-03-21.', 'date');
        }
        const result = changeLogDateData(dataRef.current, logId, newDate);
        if (!result.ok) return fail(result.reason, 'date');
        commit(result.data);
        return OK;
      },

      deleteLog(logId) {
        const current = dataRef.current;
        const photoIds = current.dailyLogs.find((l) => l.id === logId)?.photoIds ?? [];
        commit(deleteLogData(current, logId));
        removePhotos([...photoIds]);
        return OK;
      },

      // ---- Material requests ----
      addMaterialRequest(input) {
        const name = validateItemName(input.itemName);
        if (!name.ok) return fail(name.message, 'itemName');
        const quantity = validateQuantity(input.quantity);
        if (!quantity.ok) return fail(quantity.message, 'quantity');
        commit(
          addMaterialRequestData(dataRef.current, {
            id: newId(),
            siteId: input.siteId,
            itemName: name.value,
            quantity: quantity.value,
            unit: input.unit,
            urgency: input.urgency,
          }),
        );
        return OK;
      },

      updateMaterialRequest(requestId, changes) {
        const clean: {
          itemName?: string;
          quantity?: number;
          unit?: Unit;
          urgency?: Urgency;
          status?: RequestStatus;
        } = {};
        if (changes.itemName !== undefined) {
          const name = validateItemName(changes.itemName);
          if (!name.ok) return fail(name.message, 'itemName');
          clean.itemName = name.value;
        }
        if (changes.quantity !== undefined) {
          const quantity = validateQuantity(changes.quantity);
          if (!quantity.ok) return fail(quantity.message, 'quantity');
          clean.quantity = quantity.value;
        }
        if (changes.unit !== undefined) clean.unit = changes.unit;
        if (changes.urgency !== undefined) clean.urgency = changes.urgency;
        if (changes.status !== undefined) clean.status = changes.status;
        commit(updateMaterialRequestData(dataRef.current, requestId, clean));
        return OK;
      },

      deleteMaterialRequest(requestId) {
        commit(deleteMaterialRequestData(dataRef.current, requestId));
        return OK;
      },

      // ---- Sample ----
      loadSample() {
        const result = addSampleData(dataRef.current, todayLocal());
        if (!result.added) {
          setNotice({ variant: 'info', text: 'The sample is already loaded.' });
          return OK;
        }
        commit(result.data);
        return OK;
      },

      // ---- Restore ----
      replaceAllData(next) {
        dataRef.current = next;
        setData(next);
        setRestoreCount((n) => n + 1);
        const saved = saveAppData(next);
        if (saved.ok) {
          setSaveError(null);
          setCorrupted(false);
          return OK;
        }
        setSaveError(saved.reason);
        return fail(saved.reason);
      },
    };
  }, []);

  const value = useMemo<SiteDiaryContextValue>(
    () => ({ data, notice, corrupted, indexedDbAvailable, saveError, restoreCount, ...ops }),
    [data, notice, corrupted, indexedDbAvailable, saveError, restoreCount, ops],
  );

  if (!loaded) return <LoadingScreen />;

  return <SiteDiaryContext.Provider value={value}>{children}</SiteDiaryContext.Provider>;
}
