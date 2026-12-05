import { describe, expect, it } from "vitest";
import {
  MESSAGES,
  validateItemName,
  validateQuantity,
  validateSiteName,
  validateWorkDone,
  validateWorkersPresent,
} from "@/lib/validation";

describe("MESSAGES", () => {
  it("uses the fixed plain wording", () => {
    expect(MESSAGES.siteNameRequired).toBe("Please enter a site name.");
    expect(MESSAGES.workDoneRequired).toBe("Please enter the work done.");
    expect(MESSAGES.workersRange).toBe(
      "Workers present must be a whole number from 0 to 9999.",
    );
    expect(MESSAGES.quantityRange).toBe(
      "Quantity must be more than 0 and at most 999999, with up to 2 decimal places.",
    );
    expect(MESSAGES.itemNameRequired).toBe("Please enter an item name.");
  });
});

describe("validateSiteName", () => {
  it("returns the site name message for empty text", () => {
    expect(validateSiteName("   ")).toEqual({ ok: false, message: MESSAGES.siteNameRequired });
  });
  it("returns the trimmed name", () => {
    expect(validateSiteName("  Demo Estate, Block C ")).toEqual({
      ok: true,
      value: "Demo Estate, Block C",
    });
  });
});

describe("validateWorkDone", () => {
  it("returns the work done message for empty text", () => {
    expect(validateWorkDone("\n\t ")).toEqual({ ok: false, message: MESSAGES.workDoneRequired });
  });
  it("returns the trimmed text", () => {
    expect(validateWorkDone(" Poured slab \n")).toEqual({ ok: true, value: "Poured slab" });
  });
});

describe("validateItemName", () => {
  it("returns the item name message for empty text", () => {
    expect(validateItemName("")).toEqual({ ok: false, message: MESSAGES.itemNameRequired });
  });
  it("returns the trimmed name", () => {
    expect(validateItemName("  Sand ")).toEqual({ ok: true, value: "Sand" });
  });
});

describe("validateWorkersPresent", () => {
  it("accepts the edges 0 and 9999", () => {
    expect(validateWorkersPresent(0)).toEqual({ ok: true, value: 0 });
    expect(validateWorkersPresent("9999")).toEqual({ ok: true, value: 9999 });
    expect(validateWorkersPresent(" 12 ")).toEqual({ ok: true, value: 12 });
  });
  it("returns the range message outside the range or for non-whole numbers", () => {
    const fail = { ok: false, message: MESSAGES.workersRange };
    expect(validateWorkersPresent(-1)).toEqual(fail);
    expect(validateWorkersPresent(10000)).toEqual(fail);
    expect(validateWorkersPresent(2.5)).toEqual(fail);
    expect(validateWorkersPresent("")).toEqual(fail);
    expect(validateWorkersPresent("abc")).toEqual(fail);
    expect(validateWorkersPresent(Number.NaN)).toEqual(fail);
  });
});

describe("validateQuantity", () => {
  it("accepts the edges and up to 2 decimals", () => {
    expect(validateQuantity(0.01)).toEqual({ ok: true, value: 0.01 });
    expect(validateQuantity("999999")).toEqual({ ok: true, value: 999999 });
    expect(validateQuantity(" 12.5 ")).toEqual({ ok: true, value: 12.5 });
    expect(validateQuantity(1.15)).toEqual({ ok: true, value: 1.15 });
  });
  it("returns the range message for zero, negative, too big or too precise", () => {
    const fail = { ok: false, message: MESSAGES.quantityRange };
    expect(validateQuantity(0)).toEqual(fail);
    expect(validateQuantity(-3)).toEqual(fail);
    expect(validateQuantity(999999.01)).toEqual(fail);
    expect(validateQuantity(1.234)).toEqual(fail);
    expect(validateQuantity("1.234")).toEqual(fail);
    expect(validateQuantity("")).toEqual(fail);
    expect(validateQuantity(Number.NaN)).toEqual(fail);
  });
});
