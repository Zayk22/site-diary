// Field validators. Pure functions: no React, no DOM, no storage, no clock.
// Each one returns the cleaned value, or the message to show the user.

export type Validation<T> = { ok: true; value: T } | { ok: false; message: string };

export const MESSAGES = {
  siteNameRequired: "Please enter a site name.",
  workDoneRequired: "Please enter the work done.",
  workersRange: "Workers present must be a whole number from 0 to 9999.",
  quantityRange:
    "Quantity must be more than 0 and at most 999999, with up to 2 decimal places.",
  itemNameRequired: "Please enter an item name.",
} as const;

const WORKERS_MAX = 9999;
const QUANTITY_MAX = 999999;

function requiredText(input: string, message: string): Validation<string> {
  const value = typeof input === "string" ? input.trim() : "";
  return value.length > 0 ? { ok: true, value } : { ok: false, message };
}

export function validateSiteName(input: string): Validation<string> {
  return requiredText(input, MESSAGES.siteNameRequired);
}

export function validateWorkDone(input: string): Validation<string> {
  return requiredText(input, MESSAGES.workDoneRequired);
}

export function validateItemName(input: string): Validation<string> {
  return requiredText(input, MESSAGES.itemNameRequired);
}

export function validateWorkersPresent(input: string | number): Validation<number> {
  const fail: Validation<number> = { ok: false, message: MESSAGES.workersRange };
  let n: number;
  if (typeof input === "number") {
    n = input;
  } else if (typeof input === "string") {
    const text = input.trim();
    if (!/^\d{1,5}$/.test(text)) return fail;
    n = Number(text);
  } else {
    return fail;
  }
  if (!Number.isInteger(n) || n < 0 || n > WORKERS_MAX) return fail;
  return { ok: true, value: n === 0 ? 0 : n }; // turns -0 into 0
}

export function validateQuantity(input: string | number): Validation<number> {
  const fail: Validation<number> = { ok: false, message: MESSAGES.quantityRange };
  let n: number;
  if (typeof input === "number") {
    n = input;
  } else if (typeof input === "string") {
    const text = input.trim();
    if (!/^\d{1,7}(\.\d{1,2})?$/.test(text)) return fail;
    n = Number(text);
  } else {
    return fail;
  }
  if (!Number.isFinite(n) || n <= 0 || n > QUANTITY_MAX) return fail;
  const cents = Math.round(n * 100);
  // More than 2 decimal places: the value is not a whole number of cents.
  if (Math.abs(n * 100 - cents) > 1e-6) return fail;
  if (cents <= 0) return fail;
  return { ok: true, value: cents / 100 };
}
