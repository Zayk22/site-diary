// Turns stored photo ids into items the photo grid can show. Pure apart from
// the two functions passed in, so a test can use the in-memory photo store.

export type PhotoItemStatus = 'loading' | 'ready' | 'missing' | 'unavailable';

export interface PhotoItem {
  id: string;
  status: PhotoItemStatus;
  /** Object URL of the stored photo. Only set when status is 'ready'. The caller must revoke it. */
  url?: string;
}

/** What the grid needs from the Photo_Store. getPhoto from lib/storage/photoStore fits. */
export type ReadPhoto = (id: string) => Promise<{ blob: Blob } | undefined>;

export type MakeUrl = (blob: Blob) => string;

const defaultMakeUrl: MakeUrl = (blob) => URL.createObjectURL(blob);

/**
 * One item per id, in the same order.
 * - Found: 'ready' with an object URL.
 * - Not in the store (resolves undefined): 'missing'.
 * - The store fails (rejects): 'unavailable'. Never throws.
 */
export async function resolvePhotoItems(
  ids: readonly string[],
  read: ReadPhoto,
  makeUrl: MakeUrl = defaultMakeUrl,
): Promise<PhotoItem[]> {
  return Promise.all(
    ids.map(async (id): Promise<PhotoItem> => {
      try {
        const stored = await read(id);
        if (!stored) return { id, status: 'missing' };
        return { id, status: 'ready', url: makeUrl(stored.blob) };
      } catch {
        return { id, status: 'unavailable' };
      }
    }),
  );
}

/** Frees the object URLs of the given items. */
export function revokePhotoItems(items: readonly PhotoItem[]): void {
  for (const item of items) {
    if (item.url) URL.revokeObjectURL(item.url);
  }
}
