import { describe, expect, it } from "vitest";
import type { Unit } from "@/lib/types";
import { formatQuantityWithUnit, unitLabel } from "@/lib/units";

const WORDS: Array<[Unit, string, string]> = [
  ["bags", "bag", "bags"],
  ["pieces", "piece", "pieces"],
  ["tonnes", "tonne", "tonnes"],
  ["trips", "trip", "trips"],
  ["litres", "litre", "litres"],
];

describe("unitLabel", () => {
  for (const [unit, one, many] of WORDS) {
    it(`${unit}: singular at 1`, () => {
      expect(unitLabel(unit, 1)).toBe(one);
    });
    it(`${unit}: plural at 2, 0, 0.5, 1.5, 100 and 999999`, () => {
      for (const q of [2, 0, 0.5, 1.5, 100, 999999]) {
        expect(unitLabel(unit, q)).toBe(many);
      }
    });
  }
});

describe("formatQuantityWithUnit", () => {
  it("prints the number as before, with the right unit word", () => {
    expect(formatQuantityWithUnit(1, "pieces")).toBe("1 piece");
    expect(formatQuantityWithUnit(40, "bags")).toBe("40 bags");
    expect(formatQuantityWithUnit(2.5, "tonnes")).toBe("2.5 tonnes");
    expect(formatQuantityWithUnit(1.5, "trips")).toBe("1.5 trips");
    expect(formatQuantityWithUnit(0.5, "litres")).toBe("0.5 litres");
  });
});
