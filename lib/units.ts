// Unit words. Pure: no browser APIs, no interface imports.
// The word is singular when the quantity is exactly 1, plural for every other quantity (including 0.5 and 1.5).
// Words are lowercase. Callers add a capital letter where they need one.

import type { Unit } from "./types";

const UNIT_WORDS: Record<Unit, { one: string; many: string }> = {
  bags: { one: "bag", many: "bags" },
  pieces: { one: "piece", many: "pieces" },
  tonnes: { one: "tonne", many: "tonnes" },
  trips: { one: "trip", many: "trips" },
  litres: { one: "litre", many: "litres" },
};

/** The unit word for this quantity: singular only when the quantity is exactly 1. */
export function unitLabel(unit: Unit, quantity: number): string {
  const words = UNIT_WORDS[unit];
  if (words === undefined) return unit; // unknown value from old data: show it as it is
  return quantity === 1 ? words.one : words.many;
}

/** For example "1 piece" or "40 bags". The number is printed with String(), as before. */
export function formatQuantityWithUnit(quantity: number, unit: Unit): string {
  return `${quantity} ${unitLabel(unit, quantity)}`;
}
