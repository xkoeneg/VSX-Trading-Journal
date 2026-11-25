// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import {
  beatOrMiss,
  countdown,
  dayKeyPHT,
  highImpactToday,
  impactFromDescription,
  marketEffect,
  parseForexFactory,
  parseMyfxbookXml,
  shiftDayKey,
  splitMyfxbookTitle,
  timePHT,
  type CalendarEvent,
} from "@/lib/economic-calendar";
import { eventsToSave, mergePastEvents } from "@/lib/economic-calendar-cache";

const rss = `<?xml version="1.0"?><rss><channel>
<item><title>United States Core PCE Price Index MoM</title><pubDate>Mon, 24 Nov 2026 13:30:00 GMT</pubDate>
<description>&lt;table&gt;&lt;tr&gt;&lt;td&gt;1h&lt;/td&gt;&lt;td&gt;&lt;span class="sprite-high-impact"&gt;&lt;/span&gt;&lt;/td&gt;&lt;td&gt;0.2%&lt;/td&gt;&lt;td&gt;0.3%&lt;/td&gt;&lt;td&gt;0.4%&lt;/td&gt;&lt;/tr&gt;&lt;/table&gt;</description></item>
<item><title>Brazil Something</title><pubDate>garbage</pubDate><description></description></item>
</channel></rss>`;

const event = (over: Partial<CalendarEvent>): CalendarEvent => ({
  id: "x",
  title: "Core CPI m/m",
  currency: "USD",
  impact: "high",
  at: new Date("2026-11-24T13:30:00Z"),
  previous: "",
  forecast: "0.3%",
  actual: "",
  ...over,
});

describe("Myfxbook RSS", () => {
  const events = parseMyfxbookXml(rss);

  it("reads title, currency, impact, time and the three figures", () => {
    expect(events[0]).toMatchObject({
      title: "Core PCE Price Index MoM",
      currency: "USD",
      impact: "high",
      previous: "0.2%",
      forecast: "0.3%",
      actual: "0.4%",
    });
    expect(events[0]?.at?.toISOString()).toBe("2026-11-24T13:30:00.000Z");
  });

  it("keeps an item it half understands instead of dropping it", () => {
    expect(events[1]).toMatchObject({ currency: "", impact: "none", at: null, actual: "" });
  });

  it("returns nothing for text that is not XML", () => {
    expect(parseMyfxbookXml("<html>nope")).toEqual([]);
  });

  it("maps country names to currencies and reads the impact class", () => {
    expect(splitMyfxbookTitle("Euro Area GDP")).toEqual({ currency: "EUR", name: "GDP" });
    expect(impactFromDescription('<span class="sprite-medium-impact">')).toBe("medium");
    expect(impactFromDescription("nothing")).toBe("none");
  });
});

describe("Forex Factory feed", () => {
  it("keeps real events and drops holidays and broken rows", () => {
    const rows = parseForexFactory([
      {
        title: "CPI",
        country: "USD",
        date: "2026-11-25T08:30:00-05:00",
        impact: "High",
        forecast: "0.3%",
        previous: "",
      },
      {
        title: "Bank Holiday",
        country: "JPY",
        date: "2026-11-23T00:00:00-05:00",
        impact: "Holiday",
      },
      { title: "Broken", country: "USD", date: "nope", impact: "Low" },
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ title: "CPI", impact: "high", forecast: "0.3%", actual: "" });
    expect(() => parseForexFactory({})).toThrow();
  });
});

describe("figures", () => {
  it("compares actual with forecast across %, $ and K / M / B", () => {
    expect(beatOrMiss("0.4%", "0.3%")).toBe("up");
    expect(beatOrMiss("1.2M", "1.5M")).toBe("down");
    expect(beatOrMiss("$16.0B", "16000M")).toBeNull();
    expect(beatOrMiss("", "1")).toBeNull();
  });

  it("reads the effect on the dollar, turned round for unemployment and claims", () => {
    expect(marketEffect(event({ actual: "0.4%" }))).toBe("good");
    expect(marketEffect(event({ actual: "0.1%" }))).toBe("bad");
    expect(
      marketEffect(event({ title: "Initial Jobless Claims", actual: "300K", forecast: "250K" })),
    ).toBe("bad");
    expect(marketEffect(event({ actual: "" }))).toBe("pending");
    expect(marketEffect(event({ currency: "EUR", actual: "0.4%" }))).toBe("pending");
  });
});

describe("time", () => {
  it("counts down", () => {
    const now = new Date("2026-11-24T12:00:00Z");
    expect(countdown(new Date("2026-11-24T14:05:30Z"), now)).toBe("In 2h 5m");
    expect(countdown(new Date("2026-11-24T12:00:30Z"), now)).toBe("In <1m");
    expect(countdown(new Date("2026-11-24T11:00:00Z"), now)).toBe("Passed");
    expect(countdown(null, now)).toBe("—");
  });

  it("uses Philippine time for the day and the clock", () => {
    const at = new Date("2026-11-24T13:30:00Z"); // 9:30 PM in Manila
    expect(dayKeyPHT(at)).toBe("2026-11-24");
    expect(timePHT(at)).toBe("9:30 PM");
    expect(dayKeyPHT(new Date("2026-11-24T17:00:00Z"))).toBe("2026-11-25");
    expect(shiftDayKey("2026-11-30", 1)).toBe("2026-12-01");
    expect(shiftDayKey("2026-11-01", -1)).toBe("2026-10-31");
  });
});

describe("saved past events", () => {
  const now = new Date("2026-11-24T00:00:00Z");
  it("saves only events with an actual, and lets a live one replace an old copy", () => {
    const old = event({ id: "a", actual: "0.1%" });
    const merged = mergePastEvents(
      [old],
      [event({ id: "a", actual: "0.2%" }), event({ id: "b", actual: "" })],
      now,
    );
    expect(merged.map((e) => [e.id, e.actual])).toEqual([["a", "0.2%"]]);
  });

  it("forgets events older than 45 days", () => {
    const stale = event({ id: "old", actual: "1", at: new Date("2026-09-01T00:00:00Z") });
    expect(mergePastEvents([stale], [], now)).toEqual([]);
  });
});

describe("eventsToSave", () => {
  const base = {
    id: "myfxbook|a",
    title: "ADP",
    currency: "USD",
    impact: "high" as const,
    at: new Date("2026-11-04T13:15:00Z"),
    previous: "1",
    forecast: "2",
    actual: "3",
  };
  it("writes only new events or ones whose actual changed", () => {
    expect(eventsToSave([], [base])).toEqual([base]);
    expect(eventsToSave([base], [base])).toEqual([]);
    expect(eventsToSave([base], [{ ...base, actual: "4" }])).toHaveLength(1);
    expect(eventsToSave([], [{ ...base, actual: "" }])).toEqual([]);
  });
});

describe("highImpactToday", () => {
  const ev = (id: string, iso: string, over: Partial<CalendarEvent> = {}): CalendarEvent => ({
    id,
    title: id,
    currency: "USD",
    impact: "high",
    at: new Date(iso),
    previous: "",
    forecast: "",
    actual: "",
    ...over,
  });
  it("counts today's high-impact USD events and finds the next one", () => {
    const now = new Date("2026-11-24T02:00:00Z"); // 10:00 AM PHT
    const list = [
      ev("past", "2026-11-24T00:30:00Z"), // 8:30 AM PHT
      ev("next", "2026-11-24T13:30:00Z"), // 9:30 PM PHT
      ev("eur", "2026-11-24T09:00:00Z", { currency: "EUR" }),
      ev("low", "2026-11-24T10:00:00Z", { impact: "low" }),
      ev("tomorrow", "2026-11-25T13:30:00Z"),
    ];
    const r = highImpactToday(list, now);
    expect(r.count).toBe(2);
    expect(r.next?.id).toBe("next");
    expect(highImpactToday(list, now, "all").count).toBe(3);
  });
});
