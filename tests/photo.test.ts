import { afterEach, describe, expect, it, vi } from "vitest";
import { MAX_PHOTOS_PER_LOG, computeResizedDimensions, planPhotoAdds, resizeAndCompressImage } from "@/lib/photo";

interface FakeCanvas {
  width: number;
  height: number;
  getContext: ReturnType<typeof vi.fn>;
  toBlob: ReturnType<typeof vi.fn>;
}

function installFakeCanvas() {
  const drawImage = vi.fn();
  const canvas: FakeCanvas = {
    width: 0,
    height: 0,
    getContext: vi.fn(() => ({ drawImage })),
    toBlob: vi.fn((cb: (b: Blob | null) => void) => cb(new Blob(["x"], { type: "image/jpeg" }))),
  };
  vi.stubGlobal("document", { createElement: vi.fn(() => canvas) });
  return { canvas, drawImage };
}

function fakeFile(name: string, type: string): File {
  return { name, type } as unknown as File;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("computeResizedDimensions", () => {
  it("shrinks a wide photo to 1280 and keeps the ratio", () => {
    expect(computeResizedDimensions({ width: 4000, height: 3000 }, 1280)).toEqual({ width: 1280, height: 960 });
  });

  it("keeps a narrow photo as it is", () => {
    expect(computeResizedDimensions({ width: 800, height: 600 }, 1280)).toEqual({ width: 800, height: 600 });
  });

  it("never returns a height below 1", () => {
    expect(computeResizedDimensions({ width: 20000, height: 1 }, 1280).height).toBe(1);
  });
});

describe("planPhotoAdds", () => {
  it("adds all when there is room", () => {
    expect(planPhotoAdds(2, 3)).toEqual({ toAdd: 3, notAdded: 0 });
  });

  it("adds up to the limit and reports the rest", () => {
    expect(planPhotoAdds(MAX_PHOTOS_PER_LOG - 2, 5)).toEqual({ toAdd: 2, notAdded: 3 });
  });

  it("adds nothing when full", () => {
    expect(planPhotoAdds(MAX_PHOTOS_PER_LOG, 2)).toEqual({ toAdd: 0, notAdded: 2 });
  });
});

describe("resizeAndCompressImage with a mocked canvas", () => {
  it("draws at the reduced size and passes the quality to toBlob", async () => {
    const { canvas, drawImage } = installFakeCanvas();
    const close = vi.fn();
    vi.stubGlobal("createImageBitmap", vi.fn(async () => ({ width: 4000, height: 3000, close })));

    const blob = await resizeAndCompressImage(fakeFile("site.jpg", "image/jpeg"), 1280, 0.7);

    expect(canvas.width).toBe(1280);
    expect(canvas.height).toBe(960);
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 1280, 960);
    expect(canvas.toBlob).toHaveBeenCalledTimes(1);
    expect(canvas.toBlob.mock.calls[0][1]).toBe("image/jpeg");
    expect(canvas.toBlob.mock.calls[0][2]).toBe(0.7);
    expect(blob).toBeInstanceOf(Blob);
    expect(close).toHaveBeenCalled();
  });

  it("keeps the size of a photo that is already narrow", async () => {
    const { canvas } = installFakeCanvas();
    vi.stubGlobal("createImageBitmap", vi.fn(async () => ({ width: 640, height: 480 })));

    await resizeAndCompressImage(fakeFile("small.jpg", "image/jpeg"), 1280, 0.5);

    expect(canvas.width).toBe(640);
    expect(canvas.height).toBe(480);
    expect(canvas.toBlob.mock.calls[0][2]).toBe(0.5);
  });

  it("uses the Image loader when createImageBitmap is missing", async () => {
    const { canvas } = installFakeCanvas();
    vi.stubGlobal("createImageBitmap", undefined);
    class FakeImage {
      naturalWidth = 2560;
      naturalHeight = 1280;
      width = 2560;
      height = 1280;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_value: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
    vi.stubGlobal("Image", FakeImage);
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:fake");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

    await resizeAndCompressImage(fakeFile("a.png", "image/png"), 1280, 0.7);

    expect(canvas.width).toBe(1280);
    expect(canvas.height).toBe(640);
  });

  it("rejects a file that is not an image, in plain words", async () => {
    installFakeCanvas();
    vi.stubGlobal("createImageBitmap", vi.fn(async () => ({ width: 1, height: 1 })));

    await expect(resizeAndCompressImage(fakeFile("notes.pdf", "application/pdf"), 1280, 0.7)).rejects.toThrow(
      "This file is not an image that can be read.",
    );
  });

  it("rejects an image file the browser cannot decode", async () => {
    installFakeCanvas();
    vi.stubGlobal("createImageBitmap", vi.fn(async () => {
      throw new Error("decode failed");
    }));

    await expect(resizeAndCompressImage(fakeFile("broken.jpg", "image/jpeg"), 1280, 0.7)).rejects.toThrow(
      "This file is not an image that can be read.",
    );
  });
});
