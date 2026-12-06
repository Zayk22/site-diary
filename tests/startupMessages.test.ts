import { describe, it, expect } from "vitest";
import { STARTUP_MESSAGES } from "@/components/startupMessages";
import { PHOTO_MESSAGES, isIndexedDbAvailable, putPhoto } from "@/lib/storage/photoStore";
import { STORAGE_KEY, emptyAppData, loadAppData, saveAppData } from "@/lib/storage/textStore";
import type { AppData } from "@/lib/types";
import { createMemoryPhotoStore } from "./helpers/memoryIndexedDb";
import { createMemoryLocalStorage } from "./helpers/memoryLocalStorage";

// Feature: site-diary-core, Example: start-up and save-failure Notices
// **Validates: Requirements 8.6, 8.7, 8.8, 10.12**
//
// The Notice adds its own first word ("Problem." or "Warning.") inside
// components/SiteDiaryApp.tsx. That word is not exported, so it is not tested here.

// Made-up sample data.
function makeData(): AppData {
  return {
    sites: [{ id: "s1", name: "Demo Estate, Block C", location: "North gate" }],
    dailyLogs: [],
    materialRequests: [],
    currentSiteId: "s1",
  };
}

describe("Start-up and save-failure Notices", () => {
  it("8.6: unreadable stored text starts empty, keeps the raw text, and the message says so", () => {
    const raw = "{ this is not valid json";
    const storage = createMemoryLocalStorage({ [STORAGE_KEY]: raw });

    const result = loadAppData(storage);
    expect(result.corrupted).toBe(true);
    expect(result.data).toEqual(emptyAppData());
    expect(storage.getItem(STORAGE_KEY)).toBe(raw);

    const text = STARTUP_MESSAGES.dataUnreadable;
    expect(text.trim().length).toBeGreaterThan(0);
    expect(text).toContain("could not be read");
    expect(text).toContain("started empty");
    expect(text).toContain("still stored");
    expect(text).toContain("replace");
  });

  it("8.7: a failed text save returns a reason, and the message says data was not saved", () => {
    const storage = createMemoryLocalStorage();
    storage.failWrites = true;

    const result = saveAppData(makeData(), storage);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason.trim().length).toBeGreaterThan(0);
      expect(result.reason).toBe(
        "The browser would not save the data. Its storage may be full or turned off.",
      );
    }
    expect(storage.getItem(STORAGE_KEY)).toBeNull();

    const text = STARTUP_MESSAGES.notSaved;
    expect(text).toContain("was not saved");
    expect(text).toContain("still on the screen");
    expect(STARTUP_MESSAGES.downloadButton).toBe("Download a backup");
  });

  it("8.8: with no IndexedDB, photos are unavailable and the message says the log still works", async () => {
    expect(isIndexedDbAvailable(null)).toBe(false);

    const stub = createMemoryPhotoStore();
    stub.available = false;
    expect(stub.isAvailable()).toBe(false);

    const blob = new Blob(["x"]);
    const put = await putPhoto(
      { id: "p1", dailyLogId: "l1", blob, createdAt: "2024-05-06T08:00:00" },
      null,
    );
    expect(put).toEqual({ ok: false, reason: PHOTO_MESSAGES.unavailable });

    const text = STARTUP_MESSAGES.photosUnavailable;
    expect(text).toContain("Photos are not available on this device");
    expect(text).toContain("You can still write your log");
  });

  it("10.12: the three messages are plain text and no two are the same", () => {
    const messages = [
      STARTUP_MESSAGES.dataUnreadable,
      STARTUP_MESSAGES.notSaved,
      STARTUP_MESSAGES.photosUnavailable,
    ];
    for (const message of messages) {
      expect(message).toMatch(/^[\x20-\x7E]+$/); // printable ASCII only: no markup symbols, no icons
      expect(message).not.toMatch(/[<>]/);
    }
    expect(new Set(messages).size).toBe(3);
  });
});
