// In-memory stand-in for the four photo store methods, for the node test
// environment. It has the same shape as lib/storage/photoStore.ts.

export interface MemoryStoredPhoto {
  id: string;
  dailyLogId: string;
  blob: Blob;
  createdAt: string;
}

export type MemoryPutResult = { ok: true } | { ok: false; reason: string };

export interface MemoryPhotoStore {
  putPhoto(photo: MemoryStoredPhoto): Promise<MemoryPutResult>;
  getPhoto(id: string): Promise<MemoryStoredPhoto | undefined>;
  deletePhoto(id: string): Promise<void>;
  deletePhotosForLog(dailyLogId: string): Promise<void>;
  /** Mirrors isIndexedDbAvailable(). */
  isAvailable(): boolean;
  /** When true, putPhoto returns { ok: false, reason }. */
  failWrites: boolean;
  /** When false, the store is "unavailable": every method rejects. */
  available: boolean;
  /** Test inspection: ids currently stored. */
  ids(): string[];
}

const UNAVAILABLE = "IndexedDB is not available on this device.";

export function createMemoryPhotoStore(): MemoryPhotoStore {
  const photos = new Map<string, MemoryStoredPhoto>();

  const store: MemoryPhotoStore = {
    failWrites: false,
    available: true,
    isAvailable() {
      return store.available;
    },
    async putPhoto(photo) {
      if (!store.available) throw new Error(UNAVAILABLE);
      if (store.failWrites) {
        return { ok: false, reason: "The device could not save the photo." };
      }
      photos.set(photo.id, photo);
      return { ok: true };
    },
    async getPhoto(id) {
      if (!store.available) throw new Error(UNAVAILABLE);
      return photos.get(id);
    },
    async deletePhoto(id) {
      if (!store.available) throw new Error(UNAVAILABLE);
      photos.delete(id);
    },
    async deletePhotosForLog(dailyLogId) {
      if (!store.available) throw new Error(UNAVAILABLE);
      for (const [id, photo] of [...photos]) {
        if (photo.dailyLogId === dailyLogId) photos.delete(id);
      }
    },
    ids() {
      return [...photos.keys()];
    },
  };

  return store;
}
