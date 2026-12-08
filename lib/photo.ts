// ---------------------------------------------------------------------------
// Pure half. No document, window or other browser globals, at load or call time.
// ---------------------------------------------------------------------------

export interface ImageDimensions {
  width: number;
  height: number;
}

export const MAX_PHOTO_WIDTH = 1280;
export const PHOTO_QUALITY = 0.7;
export const MAX_PHOTOS_PER_LOG = 10;

/**
 * Width is the smaller of the original width and maxWidth. Height keeps the
 * aspect ratio, rounded to the nearest pixel, and is never below 1.
 */
export function computeResizedDimensions(original: ImageDimensions, maxWidth: number): ImageDimensions {
  const width = Math.max(1, Math.min(original.width, maxWidth));
  if (!(original.width > 0)) {
    return { width, height: Math.max(1, Math.round(original.height)) };
  }
  const height = Math.max(1, Math.round((original.height * width) / original.width));
  return { width, height };
}

export interface PhotoAddPlan {
  /** How many of the chosen files to add, taken in the order chosen. */
  toAdd: number;
  /** How many of the chosen files were not added because the limit was reached. */
  notAdded: number;
}

export function planPhotoAdds(
  existingCount: number,
  chosenCount: number,
  limit: number = MAX_PHOTOS_PER_LOG,
): PhotoAddPlan {
  const existing = Math.max(0, existingCount);
  const chosen = Math.max(0, chosenCount);
  const remaining = Math.max(0, limit - existing);
  const toAdd = Math.min(chosen, remaining);
  return { toAdd, notAdded: chosen - toAdd };
}

// ---------------------------------------------------------------------------
// Browser-only half. Touches document, Image and createImageBitmap, and only
// inside resizeAndCompressImage.
// ---------------------------------------------------------------------------

const NOT_AN_IMAGE = "This file is not an image that can be read.";

interface LoadedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

async function loadImage(file: File): Promise<LoadedImage> {
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file);
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      release: () => bitmap.close?.(),
    };
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(NOT_AN_IMAGE));
      el.src = url;
    });
    return {
      source: img,
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      release: () => {},
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Shrinks the image to at most maxWidth wide and compresses it as JPEG.
 * Rejects with an Error whose message is in plain words when the file cannot
 * be read as an image.
 */
export async function resizeAndCompressImage(
  file: File,
  maxWidth: number = MAX_PHOTO_WIDTH,
  quality: number = PHOTO_QUALITY,
): Promise<Blob> {
  if (file.type && !file.type.startsWith("image/")) {
    throw new Error(NOT_AN_IMAGE);
  }

  let loaded: LoadedImage;
  try {
    loaded = await loadImage(file);
  } catch {
    throw new Error(NOT_AN_IMAGE);
  }

  try {
    if (!(loaded.width > 0) || !(loaded.height > 0)) {
      throw new Error(NOT_AN_IMAGE);
    }
    const size = computeResizedDimensions({ width: loaded.width, height: loaded.height }, maxWidth);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("This device could not prepare the photo.");
    }
    context.drawImage(loaded.source, 0, 0, size.width, size.height);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("This device could not shrink the photo."));
        },
        "image/jpeg",
        quality,
      );
    });
  } finally {
    loaded.release();
  }
}
