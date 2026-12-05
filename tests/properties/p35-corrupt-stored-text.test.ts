import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { emptyAppData, loadAppData, saveAppData, STORAGE_KEY } from "@/lib/storage/textStore";
import { appDataArb } from "../helpers/arbitraries";
import { createMemoryLocalStorage } from "../helpers/memoryLocalStorage";

// Any text, JSON text, and valid saved text that has been cut short.
const storedTextArb: fc.Arbitrary<string> = fc.oneof(
  fc.string({ maxLength: 200 }),
  fc.json(),
  fc
    .tuple(appDataArb, fc.nat())
    .map(([data, cut]) => {
      const probe = createMemoryLocalStorage();
      saveAppData(data, probe);
      const text = probe.getItem(STORAGE_KEY) as string;
      return text.slice(0, cut % text.length);
    }),
);

describe("corrupt stored text", () => {
  // Feature: site-diary-core, Property 35: Corrupt stored text never crashes or loses the raw value
  // **Validates: Requirements 8.6**
  it("never throws and leaves the stored text alone", () => {
    fc.assert(
      fc.property(storedTextArb, (raw) => {
        const storage = createMemoryLocalStorage({ [STORAGE_KEY]: raw });

        const loaded = loadAppData(storage);

        expect(storage.getItem(STORAGE_KEY)).toBe(raw);
        if (loaded.corrupted) {
          expect(loaded.data).toEqual(emptyAppData());
        }
      }),
      { numRuns: 200 },
    );
  });

  it("keeps the raw text when reading fails", () => {
    const storage = createMemoryLocalStorage({ [STORAGE_KEY]: "{not json" });
    const broken = {
      getItem: () => {
        throw new Error("Storage is turned off");
      },
      setItem: storage.setItem.bind(storage),
    };
    expect(loadAppData(broken)).toEqual({ data: emptyAppData(), corrupted: true });
    expect(storage.getItem(STORAGE_KEY)).toBe("{not json");
  });
});
