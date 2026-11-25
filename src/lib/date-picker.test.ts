import { describe, expect, it } from "vitest";
import {
  formatLocalDateTime,
  formatPickerValue,
  from12Hour,
  monthGrid,
  parseLocalDateTime,
  shiftMonth,
  to12Hour,
} from "@/lib/date-picker";

describe("parseLocalDateTime / formatLocalDateTime", () => {
  it("reads and writes a date with time", () => {
    const v = parseLocalDateTime("2026-10-30T13:26");
    expect(v).toEqual({ y: 2026, m: 9, d: 30, hh: 13, mm: 26 });
    expect(v && formatLocalDateTime(v)).toBe("2026-10-30T13:26");
    expect(v && formatLocalDateTime(v, false)).toBe("2026-10-30");
  });

  it("reads a plain date as midnight", () => {
    expect(parseLocalDateTime("2026-01-05")).toEqual({ y: 2026, m: 0, d: 5, hh: 0, mm: 0 });
  });

  it("rejects empty text and dates that do not exist", () => {
    expect(parseLocalDateTime("")).toBeNull();
    expect(parseLocalDateTime("hello")).toBeNull();
    expect(parseLocalDateTime("2026-02-31")).toBeNull();
    expect(parseLocalDateTime("2026-10-30T25:00")).toBeNull();
  });
});

describe("monthGrid", () => {
  it("is 6 full weeks starting on Sunday and holds every day of the month", () => {
    const grid = monthGrid(2026, 9); // October 2026 starts on a Thursday
    expect(grid).toHaveLength(42);
    expect(grid[0]).toEqual({ y: 2026, m: 8, d: 27, inMonth: false });
    expect(grid.filter((c) => c.inMonth)).toHaveLength(31);
    expect(grid[4]).toEqual({ y: 2026, m: 9, d: 1, inMonth: true });
  });

  it("starts on the 1st when the month begins on a Sunday", () => {
    expect(monthGrid(2026, 1)[0]).toEqual({ y: 2026, m: 1, d: 1, inMonth: true });
  });
});

describe("shiftMonth", () => {
  it("rolls over the year", () => {
    expect(shiftMonth(2026, 11, 1)).toEqual({ year: 2027, month: 0 });
    expect(shiftMonth(2026, 0, -1)).toEqual({ year: 2025, month: 11 });
  });
});

describe("12-hour clock", () => {
  it("converts both ways", () => {
    expect(to12Hour(0)).toEqual({ hour: 12, pm: false });
    expect(to12Hour(12)).toEqual({ hour: 12, pm: true });
    expect(to12Hour(13)).toEqual({ hour: 1, pm: true });
    expect(from12Hour(12, false)).toBe(0);
    expect(from12Hour(12, true)).toBe(12);
    expect(from12Hour(1, true)).toBe(13);
    expect(from12Hour(11, false)).toBe(11);
  });
});

describe("formatPickerValue", () => {
  it("shows a readable date and time", () => {
    const v = { y: 2026, m: 9, d: 30, hh: 13, mm: 5 };
    expect(formatPickerValue(v)).toBe("Oct 30, 2026 · 1:05 PM");
    expect(formatPickerValue({ ...v, hh: 0 })).toBe("Oct 30, 2026 · 12:05 AM");
    expect(formatPickerValue(v, false)).toBe("Oct 30, 2026");
  });
});
