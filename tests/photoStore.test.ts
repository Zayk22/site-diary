import { describe, it, expect } from "vitest";
import {
  deletePhoto,
  deletePhotosForLog,
  getPhoto,
  isIndexedDbAvailable,
  PHOTO_MESSAGES,
  putPhoto,
  type StoredPhoto,
} from "@/lib/storage/photoStore";
import { createMemoryPhotoStore } from "./helpers/memoryIndexedDb";
import { bytesOf, photoFor } from "./helpers/photoHelpers";

// A very small IndexedDB stand-in, just enough for lib/storage/photoStore.ts.
// Requests answer on a timer. A transaction completes once all its requests
// have answered.
function createFakeFactory(options: { failPutWith?: string } = {}): IDBFactory {
  const records = new Map<string, StoredPhoto>();
  let created = false;

  function makeTransaction() {
    let pending = 0;
    let finished = false;
    const tx: Record<string, unknown> = { error: null, oncomplete: null, onabort: null, onerror: null };

    function checkDone() {
      setTimeout(() => {
        if (pending === 0 && !finished) {
          finished = true;
          (tx.oncomplete as (() => void) | null)?.();
        }
      }, 0);
    }

    function request<T>(run: () => T, failWith?: string) {
      const req: Record<string, unknown> = { result: undefined, error: null, onsuccess: null, onerror: null };
      pending++;
      setTimeout(() => {
        pending--;
        if (failWith) {
          const error = { name: failWith };
          req.error = error;
          tx.error = error;
          finished = true;
          (req.onerror as (() => void) | null)?.();
          (tx.onabort as (() => void) | null)?.();
          return;
        }
        req.result = run();
        (req.onsuccess as (() => void) | null)?.();
        checkDone();
      }, 0);
      return req;
    }

    const store = {
      put: (photo: StoredPhoto) =>
        request(() => {
          records.set(photo.id, photo);
        }, options.failPutWith),
      get: (id: string) => request(() => records.get(id)),
      delete: (id: string) =>
        request(() => {
          records.delete(id);
        }),
      index: () => ({
        getAllKeys: (logId: string) =>
          request(() => [...records.values()].filter((p) => p.dailyLogId === logId).map((p) => p.id)),
      }),
    };
    tx.objectStore = () => store;
    return tx;
  }

  const db = {
    objectStoreNames: { contains: () => created },
    createObjectStore: () => {
      created = true;
      return { createIndex: () => undefined };
    },
    transaction: () => makeTransaction(),
    close: () => undefined,
  };

  return {
    open: () => {
      const req: Record<string, unknown> = { result: db, error: null };
      setTimeout(() => {
        if (!created) (req.onupgradeneeded as (() => void) | undefined)?.();
        (req.onsuccess as (() => void) | undefined)?.();
      }, 0);
      return req;
    },
  } as unknown as IDBFactory;
}

const bytes = new Uint8Array([1, 2, 3, 250]);

describe("photoStore with a working database", () => {
  it("saves a photo and reads it back", async () => {
    const factory = createFakeFactory();
    expect(await putPhoto(photoFor("p1", "l1", bytes), factory)).toEqual({ ok: true });
    const read = await getPhoto("p1", factory);
    expect(read?.dailyLogId).toBe("l1");
    expect(await bytesOf(read!.blob)).toEqual([1, 2, 3, 250]);
  });

  it("resolves undefined for a photo that is missing", async () => {
    const factory = createFakeFactory();
    expect(await getPhoto("nothing-here", factory)).toBeUndefined();
  });

  it("deletes one photo and does not fail when it is already gone", async () => {
    const factory = createFakeFactory();
    await putPhoto(photoFor("p1", "l1", bytes), factory);
    await putPhoto(photoFor("p2", "l1", bytes), factory);
    await deletePhoto("p1", factory);
    await deletePhoto("p1", factory);
    expect(await getPhoto("p1", factory)).toBeUndefined();
    expect(await getPhoto("p2", factory)).toBeDefined();
  });

  it("deletes all photos of one log and no others", async () => {
    const factory = createFakeFactory();
    await putPhoto(photoFor("p1", "l1", bytes), factory);
    await putPhoto(photoFor("p2", "l1", bytes), factory);
    await putPhoto(photoFor("p3", "l2", bytes), factory);
    await deletePhotosForLog("l1", factory);
    expect(await getPhoto("p1", factory)).toBeUndefined();
    expect(await getPhoto("p2", factory)).toBeUndefined();
    expect(await getPhoto("p3", factory)).toBeDefined();
  });
});

describe("photoStore when a write fails", () => {
  it("returns a reason when the device is full", async () => {
    const factory = createFakeFactory({ failPutWith: "QuotaExceededError" });
    const result = await putPhoto(photoFor("p1", "l1", bytes), factory);
    expect(result).toEqual({ ok: false, reason: PHOTO_MESSAGES.full });
  });

  it("returns a reason for any other write error", async () => {
    const factory = createFakeFactory({ failPutWith: "UnknownError" });
    const result = await putPhoto(photoFor("p1", "l1", bytes), factory);
    expect(result).toEqual({ ok: false, reason: PHOTO_MESSAGES.failed });
  });

  it("the in-memory stand-in also returns a reason", async () => {
    const store = createMemoryPhotoStore();
    store.failWrites = true;
    const result = await store.putPhoto(photoFor("p1", "l1", bytes));
    expect(result.ok).toBe(false);
    expect(store.ids()).toEqual([]);
  });
});

describe("photoStore when IndexedDB is not available", () => {
  it("reports it is not available", () => {
    expect(isIndexedDbAvailable(null)).toBe(false);
    expect(isIndexedDbAvailable(createFakeFactory())).toBe(true);
  });

  it("is not available in node, and importing the module did not fail", () => {
    expect(isIndexedDbAvailable()).toBe(false);
  });

  it("putPhoto returns a reason instead of throwing", async () => {
    const result = await putPhoto(photoFor("p1", "l1", bytes), null);
    expect(result).toEqual({ ok: false, reason: PHOTO_MESSAGES.unavailable });
  });

  it("read and delete functions reject with a plain message", async () => {
    await expect(getPhoto("p1", null)).rejects.toThrow(PHOTO_MESSAGES.unavailable);
    await expect(deletePhoto("p1", null)).rejects.toThrow(PHOTO_MESSAGES.unavailable);
    await expect(deletePhotosForLog("l1", null)).rejects.toThrow(PHOTO_MESSAGES.unavailable);
  });

  it("the in-memory stand-in rejects when unavailable", async () => {
    const store = createMemoryPhotoStore();
    store.available = false;
    expect(store.isAvailable()).toBe(false);
    await expect(store.getPhoto("p1")).rejects.toThrow();
  });
});
