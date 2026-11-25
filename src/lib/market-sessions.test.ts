import { describe, expect, it } from "vitest";
import {
  MARKET_SESSIONS,
  clockLabel,
  formatLeft,
  formatPHTWindowLabel,
  isObservingDST,
  isWithinPHTWindow,
  sessionStatus,
} from "@/lib/market-sessions";
import type { PublicHoliday, SessionCountry } from "@/types/notices";

const [tokyo, london, newyork] = MARKET_SESSIONS as [
  (typeof MARKET_SESSIONS)[number],
  (typeof MARKET_SESSIONS)[number],
  (typeof MARKET_SESSIONS)[number],
];
const at = (iso: string) => new Date(iso);
const none: Partial<Record<SessionCountry, PublicHoliday[]>> = {};

describe("daylight saving", () => {
  it("London and New York follow DST, Tokyo never does", () => {
    expect(isObservingDST("Europe/London", at("2026-07-15T12:00:00.123Z"))).toBe(true);
    expect(isObservingDST("Europe/London", at("2026-11-18T12:00:00.123Z"))).toBe(false);
    expect(isObservingDST("America/New_York", at("2026-07-15T12:00:00.987Z"))).toBe(true);
    expect(isObservingDST("America/New_York", at("2026-11-18T12:00:00Z"))).toBe(false);
    expect(isObservingDST("Asia/Tokyo", at("2026-07-15T12:00:00Z"))).toBe(false);
  });
});

describe("windows", () => {
  it("handles windows that cross midnight", () => {
    const ny = newyork.summerWindow; // 9:30 PM - 4:00 AM
    expect(isWithinPHTWindow(22 * 60, ny)).toBe(true);
    expect(isWithinPHTWindow(2 * 60, ny)).toBe(true);
    expect(isWithinPHTWindow(5 * 60, ny)).toBe(false);
  });
  it("labels the windows like the old journal", () => {
    expect(formatPHTWindowLabel(tokyo.summerWindow)).toBe("8:00 AM – 2:00 PM PHT");
    expect(formatPHTWindowLabel(london.summerWindow)).toBe("3:00 PM – 11:30 PM PHT");
    expect(formatPHTWindowLabel(london.winterWindow)).toBe("4:00 PM – 12:30 AM PHT");
    expect(formatPHTWindowLabel(newyork.summerWindow)).toBe("9:30 PM – 4:00 AM PHT");
    expect(formatPHTWindowLabel(newyork.winterWindow)).toBe("10:30 PM – 5:00 AM PHT");
  });
});

describe("sessionStatus", () => {
  it("Tokyo is open and in its killzone at 9:00 AM PHT", () => {
    const s = sessionStatus(tokyo, at("2026-11-18T01:00:00Z"), none);
    expect(s.kind).toBe("open");
    expect(s.inKillzone).toBe(true);
  });
  it("London uses summer hours in July and winter hours in November", () => {
    const summer = sessionStatus(london, at("2026-07-15T07:30:00Z"), none); // 3:30 PM PHT
    expect(summer.inDST).toBe(true);
    expect(summer.kind).toBe("open");
    expect(summer.inKillzone).toBe(true);
    const winter = sessionStatus(london, at("2026-11-18T07:30:00Z"), none); // 3:30 PM PHT
    expect(winter.inDST).toBe(false);
    expect(winter.kind).toBe("closed"); // opens 4:00 PM in winter
  });
  it("New York stays open after PHT midnight", () => {
    const s = sessionStatus(newyork, at("2026-07-15T18:00:00Z"), none); // 2:00 AM Thu PHT
    expect(s.kind).toBe("open");
  });
  it("is closed on the PHT weekend", () => {
    expect(sessionStatus(london, at("2026-11-21T10:00:00Z"), none).kind).toBe("weekend");
  });
  it("is closed on a holiday of its own country, with the holiday name", () => {
    const gb = [{ date: "2026-12-25", localName: "Christmas Day", name: "Christmas Day" }];
    const s = sessionStatus(london, at("2026-12-25T10:00:00Z"), { GB: gb }); // Fri 6 PM PHT
    expect(s.kind).toBe("holiday");
    expect(s.holiday?.name).toBe("Christmas Day");
    expect(sessionStatus(tokyo, at("2026-12-25T01:00:00Z"), { GB: gb }).kind).toBe("open");
  });
});

describe("clockLabel", () => {
  it("is 12-hour with a padded hour", () => {
    expect(clockLabel("Asia/Manila", at("2026-11-18T01:05:09Z"))).toBe("09:05:09 AM");
  });
});

describe("progress and countdown", () => {
  it("counts down to the close and fills the bar while open", () => {
    // Tokyo 8 AM - 2 PM PHT; 11:00 AM PHT = halfway, 3h left.
    const s = sessionStatus(tokyo, at("2026-11-18T03:00:00Z"), none);
    expect(s.progress).toBeCloseTo(50, 5);
    expect(formatLeft(s.minutesLeft ?? 0)).toBe("3h 0m");
  });
  it("keeps counting after PHT midnight", () => {
    // New York summer 9:30 PM - 4:00 AM; 2:00 AM Thu PHT leaves 2h.
    const s = sessionStatus(newyork, at("2026-07-15T18:00:00Z"), none);
    expect(formatLeft(s.minutesLeft ?? 0)).toBe("2h 0m");
    expect(s.progress).toBeGreaterThan(60);
  });
  it("counts down to the opening when closed on a normal day", () => {
    // London winter opens 4 PM; 3:30 PM PHT leaves 30m.
    const s = sessionStatus(london, at("2026-11-18T07:30:00Z"), none);
    expect(s.progress).toBe(0);
    expect(formatLeft(s.minutesLeft ?? 0)).toBe("30m");
  });
  it("counts down to the next real opening on a weekend", () => {
    // Saturday 6 PM PHT: London reopens Monday 4 PM PHT (winter), 46 hours later.
    const s = sessionStatus(london, at("2026-11-21T10:00:00Z"), none);
    expect(s.kind).toBe("weekend");
    expect(formatLeft(s.minutesLeft ?? 0)).toBe("1d 22h");
  });
});

describe("the city's own calendar decides weekend and holiday", () => {
  // Monday 3:09 AM in Manila = Sunday 2:09 PM in New York, Sunday 7:09 PM in London, Monday 4:09 AM in Tokyo.
  const now = at("2026-11-22T19:09:00Z");
  const jp = [{ date: "2026-11-23", localName: "勤労感謝の日", name: "Labour Thanksgiving Day" }];

  it("is a weekend in New York and London while it is still Sunday there", () => {
    expect(sessionStatus(newyork, now, none).kind).toBe("weekend");
    expect(sessionStatus(london, now, none).kind).toBe("weekend");
  });
  it("counts down to the first weekday opening", () => {
    expect(formatLeft(sessionStatus(newyork, now, none).minutesLeft ?? 0)).toBe("19h 21m");
    expect(formatLeft(sessionStatus(london, now, none).minutesLeft ?? 0)).toBe("12h 51m");
  });
  it("skips a holiday when counting to the next opening", () => {
    const s = sessionStatus(tokyo, now, { JP: jp });
    expect(s.kind).toBe("holiday");
    expect(s.holiday?.name).toBe("Labour Thanksgiving Day");
    // Tokyo reopens Tuesday 8 AM PHT, not today.
    expect(formatLeft(s.minutesLeft ?? 0)).toBe("1d 4h");
  });
  it("after Friday's close the next opening is Monday, not tomorrow", () => {
    // Saturday 1 AM PHT = Friday 5 PM in London (closed, still a weekday).
    const s = sessionStatus(london, at("2026-11-20T17:00:00Z"), none);
    expect(s.kind).toBe("closed");
    expect(formatLeft(s.minutesLeft ?? 0)).toBe("2d 15h");
  });
});

describe("formatLeft with days", () => {
  it("shows days from 24 hours", () => {
    expect(formatLeft(1620)).toBe("1d 3h");
    expect(formatLeft(1439)).toBe("23h 59m");
  });
});
