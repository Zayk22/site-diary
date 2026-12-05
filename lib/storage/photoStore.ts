// Photo store. Keeps photos in IndexedDB. Imports nothing from the interface
// layer. IndexedDB is looked up when a function runs, never when the module
// loads, so this file imports safely in node. Every function takes an
// optional `factory` so tests can pass a stand-in. Pass null for "unavailable".

export interface StoredPhoto {
  id: string;
  dailyLogId: string;
  blob: Blob;
  createdAt: string;
}

export type PutPhotoResult = { ok: true } | { ok: false; reason: string };

const DB_NAME = "site-diary-photos";
const DB_VERSION = 1;
const STORE_NAME = "photos";
const LOG_INDEX = "dailyLogId";

export const PHOTO_MESSAGES = {
  unavailable: "Photos are not available on this device.",
  full: "The device is full. The photo was not saved.",
  failed: "The photo was not saved. Try again.",
  readFailed: "The photo could not be read.",
  deleteFailed: "The photo could not be deleted.",
} as const;

/** The browser's IndexedDB, or null when there is none. */
function defaultFactory(): IDBFactory | null {
  try {
    const found = (globalThis as { indexedDB?: IDBFactory }).indexedDB;
    return found ?? null;
  } catch {
    return null;
  }
}

export function isIndexedDbAvailable(factory: IDBFactory | null = defaultFactory()): boolean {
  return factory !== null;
}

function openDatabase(factory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    let request: IDBOpenDBRequest;
    try {
      request = factory.open(DB_NAME, DB_VERSION);
    } catch (error) {
      reject(error);
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex(LOG_INDEX, LOG_INDEX, { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error(PHOTO_MESSAGES.unavailable));
  });
}

/**
 * Opens the database, runs `work` in one transaction, closes the database and
 * resolves with the value `work` gives back once the transaction is complete.
 */
async function withTransaction<T>(
  factory: IDBFactory,
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore, done: (value: T) => void) => void,
): Promise<T> {
  const db = await openDatabase(factory);
  try {
    return await new Promise<T>((resolve, reject) => {
      let value: T;
      const tx = db.transaction(STORE_NAME, mode);
      tx.oncomplete = () => resolve(value);
      tx.onerror = () => reject(tx.error ?? new Error(PHOTO_MESSAGES.failed));
      tx.onabort = () => reject(tx.error ?? new Error(PHOTO_MESSAGES.failed));
      work(tx.objectStore(STORE_NAME), (v) => {
        value = v;
      });
    });
  } finally {
    db.close();
  }
}

function putFailureReason(error: unknown): string {
  const name = (error as { name?: string } | null)?.name;
  return name === "QuotaExceededError" ? PHOTO_MESSAGES.full : PHOTO_MESSAGES.failed;
}

/** Saves a photo. Never throws: a failure comes back as a reason. */
export async function putPhoto(
  photo: StoredPhoto,
  factory: IDBFactory | null = defaultFactory(),
): Promise<PutPhotoResult> {
  if (factory === null) return { ok: false, reason: PHOTO_MESSAGES.unavailable };
  try {
    await withTransaction<void>(factory, "readwrite", (store) => {
      store.put(photo);
    });
    return { ok: true };
  } catch (error) {
    return { ok: false, reason: putFailureReason(error) };
  }
}

/** Resolves undefined when there is no photo with this id. */
export async function getPhoto(
  id: string,
  factory: IDBFactory | null = defaultFactory(),
): Promise<StoredPhoto | undefined> {
  if (factory === null) throw new Error(PHOTO_MESSAGES.unavailable);
  return withTransaction<StoredPhoto | undefined>(factory, "readonly", (store, done) => {
    const request = store.get(id);
    request.onsuccess = () => done(request.result as StoredPhoto | undefined);
  });
}

/** Deleting a photo that is not there is not an error. */
export async function deletePhoto(
  id: string,
  factory: IDBFactory | null = defaultFactory(),
): Promise<void> {
  if (factory === null) throw new Error(PHOTO_MESSAGES.unavailable);
  await withTransaction<void>(factory, "readwrite", (store) => {
    store.delete(id);
  });
}

export async function deletePhotosForLog(
  dailyLogId: string,
  factory: IDBFactory | null = defaultFactory(),
): Promise<void> {
  if (factory === null) throw new Error(PHOTO_MESSAGES.unavailable);
  await withTransaction<void>(factory, "readwrite", (store) => {
    const request = store.index(LOG_INDEX).getAllKeys(dailyLogId);
    request.onsuccess = () => {
      for (const key of request.result) store.delete(key);
    };
  });
}
