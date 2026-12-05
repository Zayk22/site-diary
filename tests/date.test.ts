import { describe, expect, it } from "vitest";
import {
  compareLogDates,
  formatLogDate,
  isValidLogDate,
  parseLogDate,
  shiftLogDate,
  todayLocal,
} from "@/lib/date";

describe("isValidLogDate", () => {
  it("handles leap days", () => {
    expect(isValidLogDate("2024-02-29")).toBe(true);
    expect(isValidLogDate("2000-02-29")).toBe(true);
    expect(isValidLogDate("2023-02-29")).toBe(false);
    expect(isValidLogDate("1900-02-29")).toBe(false);
  });

  it("handles month ends", () => {
    expect(isValidLogDate("2025-01-31")).toBe(true);
    expect(isValidLogDate("2025-04-30")).toBe(true);
    expect(isValidLogDate("2025-04-31")).toBe(false);
    expect(isValidLogDate("2025-12-31")).toBe(true);
    expect(isValidLogDate("2025-13-01")).toBe(false);
    expect(isValidLogDate("2025-00-10")).toBe(false);
    expect(isValidLogDate("2025-05-00")).toBe(false);
  });

  it("rejects wrong shapes", () => {
    expect(isValidLogDate("2025-5-6")).toBe(false);
    expect(isValidLogDate("2025/05/06")).toBe(false);
    expect(isValidLogDate(" 2025-05-06")).toBe(false);
    expect(isValidLogDate("")).toBe(false);
  });
});

describe("parseLogDate and formatLogDate", () => {
  it("round-trips an example", () => {
    expect(parseLogDate("2024-02-29")).toEqual({ year: 2024, month: 2, day: 29 });
    expect(formatLogDate({ year: 2024, month: 2, day: 9 })).toBe("2024-02-09");
    expect(formatLogDate({ year: 5, month: 1, day: 1 })).toBe("0005-01-01");
  });

  it("throws on invalid input", () => {
    expect(() => parseLogDate("2023-02-29")).toThrow(RangeError);
    expect(() => formatLogDate({ year: 2023, month: 2, day: 29 })).toThrow(RangeError);
  });
});

describe("compareLogDates", () => {
  it("orders by calendar date", () => {
    expect(compareLogDates("2025-01-31", "2025-02-01")).toBeLessThan(0);
    expect(compareLogDates("2026-01-01", "2025-12-31")).toBeGreaterThan(0);
    expect(compareLogDates("2025-06-15", "2025-06-15")).toBe(0);
  });
});

describe("shiftLogDate", () => {
  it("does nothing for 0 days", () => {
    expect(shiftLogDate("2025-06-15", 0)).toBe("2025-06-15");
  });

  it("crosses month borders", () => {
    expect(shiftLogDate("2025-01-31", 1)).toBe("2025-02-01");
    expect(shiftLogDate("2025-03-01", -1)).toBe("2025-02-28");
    expect(shiftLogDate("2025-04-30", 1)).toBe("2025-05-01");
  });

  it("crosses year borders", () => {
    expect(shiftLogDate("2025-12-31", 1)).toBe("2026-01-01");
    expect(shiftLogDate("2026-01-01", -1)).toBe("2025-12-31");
    expect(shiftLogDate("2025-12-31", 365)).toBe("2026-12-31");
    expect(shiftLogDate("2025-12-31", 366)).toBe("2027-01-01");
  });

  it("handles leap days", () => {
    expect(shiftLogDate("2024-02-28", 1)).toBe("2024-02-29");
    expect(shiftLogDate("2024-02-29", 1)).toBe("2024-03-01");
    expect(shiftLogDate("2024-03-01", -1)).toBe("2024-02-29");
    expect(shiftLogDate("2024-02-29", 365)).toBe("2025-02-28");
    expect(shiftLogDate("2023-02-28", 1)).toBe("2023-03-01");
  });

  it("goes back two days for the sample data", () => {
    expect(shiftLogDate("2025-01-01", -2)).toBe("2024-12-30");
  });

  it("rejects fractional days and results outside the year range", () => {
    expect(() => shiftLogDate("2025-01-01", 1.5)).toThrow(RangeError);
    expect(() => shiftLogDate("0000-01-01", -1)).toThrow(RangeError);
    expect(() => shiftLogDate("9999-12-31", 1)).toThrow(RangeError);
  });
});

describe("todayLocal", () => {
  it("uses the local calendar date just before midnight", () => {
    // Built from local parts, so the result does not depend on the machine's zone.
    const clock = () => new Date(2025, 11, 31, 23, 59, 59, 999);
    expect(todayLocal(clock)).toBe("2025-12-31");
  });

  it("uses the local calendar date just after midnight", () => {
    const clock = () => new Date(2026, 0, 1, 0, 0, 0, 0);
    expect(todayLocal(clock)).toBe("2026-01-01");
  });

  it("gives a leap day", () => {
    const clock = () => new Date(2024, 1, 29, 12, 0, 0);
    expect(todayLocal(clock)).toBe("2024-02-29");
  });

  it("pads single-digit months and days", () => {
    const clock = () => new Date(2025, 2, 5, 8, 30, 0);
    expect(todayLocal(clock)).toBe("2025-03-05");
  });

  it("returns a valid Log_Date with the default clock", () => {
    expect(isValidLogDate(todayLocal())).toBe(true);
  });
});
