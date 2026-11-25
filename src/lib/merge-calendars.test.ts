import { mergeCalendars, type CalendarEvent } from "@/lib/economic-calendar";

const AT = new Date("2026-11-25T13:30:00Z");

const event = (over: Partial<CalendarEvent>): CalendarEvent => ({
  id: "x",
  title: "Core PCE Price Index MoM",
  currency: "USD",
  impact: "high",
  at: AT,
  previous: "",
  forecast: "",
  actual: "",
  ...over,
});

describe("mergeCalendars", () => {
  it("keeps an event only one source has", () => {
    const myfxbook = [event({ id: "m1" })];
    const forexfactory = [
      event({ id: "f1", title: "FOMC Statement", at: new Date(AT.getTime() + 3_600_000) }),
    ];
    expect(mergeCalendars(myfxbook, forexfactory).map((e) => e.id)).toEqual(["m1", "f1"]);
  });

  it("shows a release both sources list once, as the first list has it", () => {
    const first = [event({ id: "m1" })];
    const second = [event({ id: "f1", title: "Core PCE Price Index m/m" })];
    expect(mergeCalendars(first, second).map((e) => e.id)).toEqual(["m1"]);
    expect(mergeCalendars(second, first).map((e) => e.id)).toEqual(["f1"]);
  });

  it("keeps two different releases at the same time", () => {
    const first = [event({ id: "a", title: "Nonfarm Payrolls" })];
    const second = [event({ id: "b", title: "Unemployment Rate" })];
    expect(mergeCalendars(first, second)).toHaveLength(2);
  });

  it("keeps the same name on another currency or at another time", () => {
    const first = [event({ id: "a" })];
    expect(mergeCalendars(first, [event({ id: "b", currency: "EUR" })])).toHaveLength(2);
    expect(
      mergeCalendars(first, [event({ id: "c", at: new Date(AT.getTime() + 600_000) })]),
    ).toHaveLength(2);
  });

  it("keeps events with no time, and works with one list or none", () => {
    const noTime = [event({ id: "n1", at: null }), event({ id: "n2", at: null })];
    expect(mergeCalendars(noTime, noTime)).toHaveLength(4);
    expect(mergeCalendars([])).toEqual([]);
    expect(mergeCalendars([event({ id: "a" })])).toHaveLength(1);
  });
});
