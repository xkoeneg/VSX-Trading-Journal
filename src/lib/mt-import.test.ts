import { describe, expect, it } from "vitest";
import { NO_CHART_NOTES } from "@/lib/chart-notes";
import type { MtTrade } from "@/lib/mt-fields";
import { keepTicket, splitImport, toNewTrades, userNotes } from "@/lib/mt-import";
import type { Trade } from "@/types/trading";

const mt = (over: Partial<MtTrade> = {}): MtTrade => ({
  ticket: "1001",
  symbol: "NQ",
  side: "Short",
  size: 1,
  openedAt: "2026-09-09T13:31:00.000Z", // 9:31 PM in the Philippines
  closedAt: "2026-09-09T13:34:30.000Z",
  entry: 29415.59,
  exit: 29400,
  stopLoss: 29451.44,
  takeProfit: 29306.99,
  pnl: -42.49,
  ...over,
});

const saved = (over: Partial<Trade> = {}): Trade => ({
  id: "t1",
  accountId: "a1",
  tradeNumber: 4,
  symbol: "NQ",
  side: "Short",
  session: "NY",
  setups: ["ORB"],
  confluences: [],
  mistakes: [],
  tags: [],
  entry: 29415.59,
  exit: 29400,
  stopLoss: 29451.44,
  takeProfit: 29306.99,
  size: 1,
  pnl: -42.49,
  risk: 50,
  openedAt: "2026-09-09T13:31:00.000Z",
  closedAt: "2026-09-09T13:34:30.000Z",
  notes: "MT ticket 1001",
  rules: "followed",
  mistakesAnalysis: null,
  emotions: [],
  reviewedAt: null,
  lessons: "Wait",
  chartNotes: NO_CHART_NOTES,
  ...over,
});

describe("toNewTrades", () => {
  it("carries the stop, target and close time, and keeps the ticket in the notes", () => {
    const [t] = toNewTrades([mt()], "a1", true, [saved({ tradeNumber: 9, accountId: "a1" })]);
    expect(t).toMatchObject({
      accountId: "a1",
      tradeNumber: 10,
      stopLoss: 29451.44,
      takeProfit: 29306.99,
      closedAt: "2026-09-09T13:34:30.000Z",
      notes: "MT ticket 1001",
      rules: "followed",
    });
  });

  it("starts every imported trade without emotions and waiting for its review", () => {
    const [t] = toNewTrades([mt()], "a1", true);
    expect(t).toMatchObject({ emotions: [], reviewedAt: null });
  });

  it("numbers oldest first", () => {
    const later = mt({ ticket: "2", openedAt: "2026-09-10T13:00:00.000Z" });
    const earlier = mt({ ticket: "1", openedAt: "2026-09-08T13:00:00.000Z" });
    expect(toNewTrades([later, earlier], "a1", false).map((t) => [t.notes, t.tradeNumber])).toEqual(
      [
        ["MT ticket 1", 1],
        ["MT ticket 2", 2],
      ],
    );
  });
});

describe("splitImport", () => {
  it("adds trades that are not in the account yet", () => {
    expect(splitImport([mt()], "a1", [])).toEqual({ fresh: [mt()], fixes: [], duplicates: 0 });
  });

  it("skips a trade that is already there and right", () => {
    const result = splitImport([mt()], "a1", [saved()]);
    expect(result).toEqual({ fresh: [], fixes: [], duplicates: 1 });
  });

  it("only looks at the chosen account", () => {
    const result = splitImport([mt()], "a2", [saved()]);
    expect(result.fresh).toHaveLength(1);
  });

  it("recognises an old import by its ticket and corrects its time instead of adding it twice", () => {
    // Imported before the broker clock was converted: 16:31 was saved as if it were local time.
    const wrong = saved({
      openedAt: new Date(2026, 8, 9, 16, 31).toISOString(),
      closedAt: null,
      stopLoss: null,
      takeProfit: null,
    });
    const { fresh, fixes, duplicates } = splitImport([mt()], "a1", [wrong]);
    expect(fresh).toEqual([]);
    expect(duplicates).toBe(0);
    expect(fixes).toHaveLength(1);
    const [fix] = fixes;
    expect(fix?.before).toBe(wrong);
    expect(fix?.update).toMatchObject({
      openedAt: "2026-09-09T13:31:00.000Z",
      closedAt: "2026-09-09T13:34:30.000Z",
      stopLoss: 29451.44,
      takeProfit: 29306.99,
      // Everything the user wrote stays.
      setups: ["ORB"],
      session: "NY",
      lessons: "Wait",
      tradeNumber: 4,
    });
    expect(fix?.update).not.toHaveProperty("id");
  });

  it("fills a missing stop and target but never overwrites ones that are set", () => {
    const some = saved({ stopLoss: 1, takeProfit: null, closedAt: null });
    const [fix] = splitImport([mt()], "a1", [some]).fixes;
    expect(fix?.update).toMatchObject({
      stopLoss: 1,
      takeProfit: 29306.99,
      closedAt: "2026-09-09T13:34:30.000Z",
    });
  });

  it("still catches a trade that has no ticket in its notes by its time, entry and size", () => {
    const manual = saved({ notes: null });
    expect(splitImport([mt()], "a1", [manual])).toEqual({ fresh: [], fixes: [], duplicates: 1 });
  });
});

describe("userNotes", () => {
  it("hides the MT ticket but keeps what the user wrote", () => {
    expect(userNotes("MT ticket 125094491")).toBeNull();
    expect(userNotes("MT ticket 125094491\nTook it late")).toBe("Took it late");
    expect(userNotes("Took it late")).toBe("Took it late");
    expect(userNotes(null)).toBeNull();
    expect(userNotes("   ")).toBeNull();
  });
});

describe("keepTicket", () => {
  it("puts the trade's MT ticket back in front of what the user typed", () => {
    expect(keepTicket("Took it late", "MT ticket 1001")).toBe("MT ticket 1001\nTook it late");
    expect(keepTicket("Changed", "MT ticket 1001\nOld note")).toBe("MT ticket 1001\nChanged");
  });

  it("keeps just the ticket when the notes are cleared, so a re-import still recognises the trade", () => {
    expect(keepTicket("  ", "MT ticket 1001\nOld note")).toBe("MT ticket 1001");
  });

  it("is plain notes for a trade that was not imported", () => {
    expect(keepTicket(" Hello ", null)).toBe("Hello");
    expect(keepTicket("", "Just a note")).toBeNull();
    expect(keepTicket("", null)).toBeNull();
  });
});
