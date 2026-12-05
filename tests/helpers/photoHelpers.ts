import fc from "fast-check";
import type { AppData } from "@/lib/types";
import type { MemoryPhotoStore, MemoryStoredPhoto } from "./memoryIndexedDb";

/** Small random byte arrays. */
export const bytesArb: fc.Arbitrary<Uint8Array> = fc.uint8Array({ maxLength: 64 });

export function blobFrom(bytes: Uint8Array): Blob {
  return new Blob([bytes as BlobPart]);
}

export async function bytesOf(blob: Blob): Promise<number[]> {
  return [...new Uint8Array(await blob.arrayBuffer())];
}

/** A stored photo for a given id and log. */
export function photoFor(id: string, dailyLogId: string, bytes: Uint8Array): MemoryStoredPhoto {
  return { id, dailyLogId, blob: blobFrom(bytes), createdAt: "2024-05-06T08:00:00.000Z" };
}

/**
 * Puts one photo in the store for every photo id on every log. The bytes are
 * the id's text, so each photo is different and easy to check later.
 */
export async function seedPhotos(store: MemoryPhotoStore, data: AppData): Promise<void> {
  const encoder = new TextEncoder();
  for (const log of data.dailyLogs) {
    for (const photoId of log.photoIds) {
      await store.putPhoto(photoFor(photoId, log.id, encoder.encode(photoId)));
    }
  }
}
