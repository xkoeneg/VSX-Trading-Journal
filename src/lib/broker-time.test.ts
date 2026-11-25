import { describe, expect, it } from "vitest";
import {
  brokerClockToIso,
  DEFAULT_BROKER_OFFSET,
  parseBrokerOffset,
  usSummerTime,
} from "@/lib/broker-time";

const clock = (y: number, m: number, d: number, hh: number, mm = 0, ss = 0) => ({
  y,
  m,
  d,
  hh,
  mm,
  ss,
});

describe("brokerClockToIso", () => {
  it("turns a GMT+3 server time into the real moment: 16:31 there is 9:31 PM in the Philippines", () => {
    const iso = brokerClockToIso(clock(2026, 9, 9, 16, 31), 3);
    expect(iso).toBe("2026-09-09T13:31:00.000Z");
    expect(iso).toBe(new Date("2026-09-09T21:31:00+08:00").toISOString());
  });

  it("crosses midnight in both directions", () => {
    expect(brokerClockToIso(clock(2026, 9, 9, 1, 0), 3)).toBe("2026-09-08T22:00:00.000Z");
    expect(brokerClockToIso(clock(2026, 12, 31, 23, 30), -2)).toBe("2027-01-01T01:30:00.000Z");
  });

  it("rejects times that do not exist", () => {
    expect(brokerClockToIso(clock(2026, 13, 1, 10), 3)).toBeNull();
    expect(brokerClockToIso(clock(2026, 2, 31, 10), 3)).toBeNull();
    expect(brokerClockToIso(clock(2026, 9, 9, 24), 3)).toBeNull();
    expect(brokerClockToIso(clock(2026, 9, 9, 10, 60), 3)).toBeNull();
  });

  it("follows US summer time with the auto setting: GMT+3 in summer, GMT+2 in winter", () => {
    expect(brokerClockToIso(clock(2026, 7, 1, 12), "auto")).toBe("2026-07-01T09:00:00.000Z");
    expect(brokerClockToIso(clock(2026, 12, 1, 12), "auto")).toBe("2026-12-01T10:00:00.000Z");
  });
});

describe("usSummerTime", () => {
  it("starts on the 2nd Sunday of March and ends on the 1st Sunday of November", () => {
    // 2026: March 8 and November 1 (both Sundays).
    expect(usSummerTime(2026, 3, 7)).toBe(false);
    expect(usSummerTime(2026, 3, 8)).toBe(true);
    expect(usSummerTime(2026, 10, 31)).toBe(true);
    expect(usSummerTime(2026, 11, 1)).toBe(false);
    // 2027: March 14 and November 7.
    expect(usSummerTime(2027, 3, 13)).toBe(false);
    expect(usSummerTime(2027, 3, 14)).toBe(true);
    expect(usSummerTime(2027, 11, 6)).toBe(true);
    expect(usSummerTime(2027, 11, 7)).toBe(false);
  });
});

describe("parseBrokerOffset", () => {
  it("reads numbers, text numbers and auto, and falls back to GMT+3", () => {
    expect(parseBrokerOffset("2")).toBe(2);
    expect(parseBrokerOffset(4)).toBe(4);
    expect(parseBrokerOffset("auto")).toBe("auto");
    expect(parseBrokerOffset("huh")).toBe(DEFAULT_BROKER_OFFSET);
    expect(parseBrokerOffset("2.5")).toBe(DEFAULT_BROKER_OFFSET);
    expect(parseBrokerOffset(null)).toBe(DEFAULT_BROKER_OFFSET);
    expect(DEFAULT_BROKER_OFFSET).toBe(3);
  });
});
