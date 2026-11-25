import {
  addDays,
  dayStatus,
  gridColumns,
  lifeStats,
  planFor,
  weekdayOf,
  DEFAULT_LIFE_STATE,
} from "@/lib/life";
import {
  cleanConfig,
  completeAll,
  configError,
  correctItem,
  editChallenge,
  resetProgress,
  setDayText,
  startChallenge,
  toggleItem,
  undoRecheck,
  spendRecheck,
} from "@/lib/life-actions";
import type { ChallengeConfig, LifeState } from "@/types/life";

// 2026-11-09 is a Monday.
const START = "2026-11-09";
const item = (id: string, since = START) => ({ id, text: id, since });

const config: ChallengeConfig = {
  title: "Monk Mode",
  motto: "",
  durationDays: 10,
  recheckTokens: 1,
  categories: [
    {
      id: "c1",
      label: "Body",
      color: "green",
      iconKind: "icon",
      iconValue: "Dumbbell",
      items: [item("gym"), item("water")],
    },
  ],
  weeklyEnabled: true,
  weekly: [{ ...item("review"), days: ["Mon", "Wed"] }],
};

const state = (logs: LifeState["logs"] = {}): LifeState => ({
  ...DEFAULT_LIFE_STATE,
  config,
  startDate: START,
  logs,
});
const all = ["gym", "water", "review"];

describe("dates", () => {
  it("adds days across a month and finds the weekday", () => {
    expect(addDays("2026-11-29", 3)).toBe("2026-12-02");
    expect(weekdayOf("2026-11-09")).toBe("Mon");
    expect(weekdayOf("2026-11-15")).toBe("Sun");
  });
});

describe("planFor", () => {
  it("asks for the daily items, plus the weekly items of that weekday", () => {
    expect(planFor(config, "2026-11-09").ids).toEqual(["gym", "water", "review"]);
    expect(planFor(config, "2026-11-10").ids).toEqual(["gym", "water"]);
  });

  it("does not ask for the weekly items when the feature is off", () => {
    expect(planFor({ ...config, weeklyEnabled: false }, "2026-11-09").ids).toEqual([
      "gym",
      "water",
    ]);
  });

  it("only asks for items that existed on that day", () => {
    const later = {
      ...config,
      categories: [{ ...config.categories[0]!, items: [item("gym"), item("new", "2026-11-12")] }],
    };
    expect(planFor(later, "2026-11-10").ids).toEqual(["gym"]);
    expect(planFor(later, "2026-11-12").ids).toContain("new");
  });
});

describe("dayStatus", () => {
  const today = "2026-11-11";
  it("is upcoming, pending, complete, failed or grace", () => {
    const s = state({
      "2026-11-09": { done: all, recheck: false, reason: null, note: null },
      "2026-11-10": { done: ["gym"], recheck: true, reason: null, note: null },
    });
    expect(dayStatus(s, "2026-11-12", today)).toBe("upcoming");
    expect(dayStatus(s, "2026-11-11", today)).toBe("pending");
    expect(dayStatus(s, "2026-11-09", today)).toBe("complete");
    expect(dayStatus(s, "2026-11-10", today)).toBe("grace");
    expect(dayStatus(state(), "2026-11-10", today)).toBe("failed");
  });
});

describe("lifeStats", () => {
  it("counts days, tokens, score and the streak, which includes a completed today", () => {
    const today = "2026-11-12";
    const s = state({
      "2026-11-09": { done: all, recheck: false, reason: null, note: null },
      "2026-11-10": { done: [], recheck: true, reason: null, note: null },
      "2026-11-11": { done: ["gym", "water"], recheck: false, reason: null, note: null },
      "2026-11-12": { done: ["gym", "water"], recheck: false, reason: null, note: null },
    });
    const stats = lifeStats(s, today);
    expect(stats.completed).toBe(3); // Mon complete, Tue saved, Thu (today) complete
    expect(stats.failed).toBe(1); // Wed: the weekly item is missing
    expect(stats.score).toBe(75);
    expect(stats.tokensUsed).toBe(1);
    expect(stats.tokensLeft).toBe(0);
    expect(stats.streak).toBe(1); // today is complete, Wednesday failed
    expect(stats.dayNumber).toBe(4);
    expect(stats.endDate).toBe("2026-11-18");
    expect(stats.daysLeft).toBe(6);
    expect(stats.today).toEqual({ done: 2, total: 2 });
  });

  it("has nothing before a challenge has started", () => {
    expect(lifeStats(DEFAULT_LIFE_STATE, "2026-11-12").grid).toEqual([]);
  });
});

describe("gridColumns", () => {
  it("scales with the length and never goes past ten on a phone", () => {
    expect(gridColumns(21)).toEqual({ phone: 7, desktop: 7 });
    expect(gridColumns(100)).toEqual({ phone: 10, desktop: 20 });
  });
});

describe("actions", () => {
  it("ticks, unticks and completes a day", () => {
    let s = toggleItem(state(), START, "gym");
    expect(s.logs[START]?.done).toEqual(["gym"]);
    s = toggleItem(s, START, "gym");
    expect(s.logs[START]?.done).toEqual([]);
    expect(completeAll(state(), START).logs[START]?.done.sort()).toEqual([...all].sort());
  });

  it("never lets the last missing item be ticked on a failed day", () => {
    const s = state({ "2026-11-10": { done: ["gym"], recheck: false, reason: null, note: null } });
    expect(correctItem(s, "2026-11-10", "water").blocked).toBe(true);
    const free = state({ "2026-11-10": { done: [], recheck: false, reason: null, note: null } });
    expect(correctItem(free, "2026-11-10", "gym")).toMatchObject({ blocked: false });
  });

  it("saves a failed day with a token, and refunds it when undone", () => {
    const today = "2026-11-12";
    const saved = spendRecheck(state(), "2026-11-10", today, " slept badly ");
    expect(saved?.logs["2026-11-10"]).toMatchObject({ recheck: true, note: "slept badly" });
    expect(dayStatus(saved!, "2026-11-10", today)).toBe("grace");
    expect(lifeStats(saved!, today).tokensLeft).toBe(0);
    expect(spendRecheck(saved!, "2026-11-11", today, "")).toBeNull(); // no token left
    expect(lifeStats(undoRecheck(saved!, "2026-11-10"), today).tokensLeft).toBe(1);
  });

  it("does not re-check a day that is not failed", () => {
    expect(spendRecheck(state(), "2026-11-12", "2026-11-12", "")).toBeNull();
  });

  it("stores a trimmed reason, or nothing when it is blank", () => {
    const s = setDayText(state(), "2026-11-10", "reason", "  sick ");
    expect(s.logs["2026-11-10"]?.reason).toBe("sick");
    expect(setDayText(s, "2026-11-10", "reason", "  ").logs["2026-11-10"]?.reason).toBeNull();
  });
});

describe("setups", () => {
  it("cleans blank names and items", () => {
    const clean = cleanConfig({
      ...config,
      title: "  Hi ",
      categories: [{ ...config.categories[0]!, items: [item(" "), { ...item("a"), text: " a " }] }],
    });
    expect(clean.title).toBe("Hi");
    expect(clean.categories[0]?.items.map((i) => i.text)).toEqual(["a"]);
  });

  it("says what is missing", () => {
    expect(configError({ ...config, title: " " })).toMatch(/name/);
    expect(configError({ ...config, durationDays: 0 })).toMatch(/days/);
    expect(configError({ ...config, recheckTokens: 100 })).toMatch(/tokens/);
    expect(configError({ ...config, categories: [], weeklyEnabled: false })).toMatch(/category/);
    const hollow = {
      ...config,
      weeklyEnabled: false,
      categories: [{ ...config.categories[0]!, items: [] }],
    };
    expect(configError(hollow)).toBe("Add at least one item to “Body”.");
    // Weekly routines are never required: one daily item is enough.
    expect(configError({ ...config, weeklyEnabled: false, weekly: [] })).toBeNull();
    expect(configError(config)).toBeNull();
  });

  it("starts, edits and resets", () => {
    const running = state({ [START]: { done: all, recheck: false, reason: null, note: null } });
    const started = startChallenge(running, { ...config, title: " New " }, "2026-11-20");
    expect(started).toMatchObject({ startDate: "2026-11-20", logs: {} });
    expect(started.config.title).toBe("New");
    // Editing keeps progress and the locked duration / tokens.
    const edited = editChallenge(running, {
      ...config,
      title: "Renamed",
      durationDays: 99,
      recheckTokens: 9,
    });
    expect(edited.logs).toBe(running.logs);
    expect(edited.config).toMatchObject({ title: "Renamed", durationDays: 10, recheckTokens: 1 });
    expect(resetProgress(running, "2026-11-20")).toMatchObject({
      startDate: "2026-11-20",
      logs: {},
    });
  });
});
