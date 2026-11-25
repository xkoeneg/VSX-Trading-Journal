import {
  DEFAULT_NOTIFICATION_SETTINGS,
  type NotificationSettings,
} from "@/lib/notification-settings";
import {
  badgeTone,
  buildNotifications,
  isBadTone,
  timeAgo,
  type AppNotification,
  type NotificationContext,
} from "@/lib/notifications";
import type { CalendarEvent } from "@/lib/economic-calendar";
import type { Account } from "@/types/account";
import type { Trade } from "@/types/trading";

// 2026-11-25 20:00 PHT (a Wednesday) = 12:00 UTC. The trading day runs 5 AM to 5 AM PHT.
const NOW = new Date("2026-11-25T12:00:00Z");
const minutes = (m: number) => new Date(NOW.getTime() + m * 60_000);

const event = (over: Partial<CalendarEvent>): CalendarEvent => ({
  id: "e",
  title: "CPI",
  currency: "USD",
  impact: "high",
  at: minutes(10),
  previous: "",
  forecast: "",
  actual: "",
  ...over,
});

const account = (over: Partial<Account> = {}): Account =>
  ({
    id: "a1",
    name: "Main",
    startingBalance: 10_000,
    balance: 10_000,
    liquidationLevel: null,
    liquidationFloor: null,
    trailingDrawdown: false,
    dailyLossLimit: null,
    dailyResetHour: 5,
    violated: false,
    ...over,
  }) as Account;

const trade = (over: Partial<Trade> = {}): Trade =>
  ({
    id: "t1",
    accountId: "a1",
    tradeNumber: 1,
    symbol: "EURUSD",
    mistakes: [],
    pnl: 100,
    openedAt: minutes(-60).toISOString(),
    reviewedAt: null,
    rules: null,
    ...over,
  }) as Trade;

const build = (
  over: Omit<Partial<NotificationContext>, "settings"> & {
    settings?: Partial<NotificationSettings>;
  } = {},
) =>
  buildNotifications({
    now: NOW,
    calendar: [],
    sessions: [],
    trades: [],
    accounts: [],
    payouts: [],
    ...over,
    settings: { ...DEFAULT_NOTIFICATION_SETTINGS, ...over.settings },
  });

describe("high impact news", () => {
  it("summarises today's red folders, and counts only the chosen currency", () => {
    const calendar = [
      event({ id: "a", at: minutes(30) }),
      event({ id: "b", currency: "EUR", at: minutes(40) }),
      event({ id: "c", impact: "medium", at: minutes(50) }),
    ];
    expect(build({ calendar }).highImpact?.count).toBe(1);
    expect(build({ calendar, settings: { newsCurrency: "all" } }).highImpact?.count).toBe(2);
  });

  it("has no summary while the calendar is not loaded, or when news is off", () => {
    expect(build({ calendar: null }).highImpact).toBeNull();
    expect(build({ calendar: [event({})], settings: { news: false } }).highImpact).toBeNull();
  });

  it("gives a heads-up only inside the lead time, and it pops up", () => {
    const calendar = [
      event({ id: "soon", at: minutes(10) }),
      event({ id: "later", at: minutes(45) }),
    ];
    const items = build({ calendar }).items;
    expect(items.map((i) => i.id)).toEqual(["news|soon"]);
    expect(items[0]).toMatchObject({ alert: true, tone: "danger", title: "USD CPI" });
  });

  it("gives nothing for an event that has passed", () => {
    expect(build({ calendar: [event({ at: minutes(-5) })] }).items).toEqual([]);
  });
});

describe("sessions", () => {
  const sessions = [
    { key: "london", cityLabel: "London", minutesToOpen: 12, minutesToKillzone: 12 },
  ];

  it("is off by default", () => {
    expect(build({ sessions }).items).toEqual([]);
  });

  it("gives one heads-up when the killzone starts with the session", () => {
    const items = build({ sessions, settings: { sessions: true } }).items;
    expect(items).toHaveLength(1);
    expect(items[0]?.title).toBe("London killzone");
  });

  it("gives both when they start apart, and nothing when far away", () => {
    const apart = [
      { key: "newyork", cityLabel: "New York", minutesToOpen: 14, minutesToKillzone: 5 },
    ];
    expect(build({ sessions: apart, settings: { sessions: true } }).items).toHaveLength(2);
    const far = [{ key: "tokyo", cityLabel: "Tokyo", minutesToOpen: 600, minutesToKillzone: 600 }];
    expect(build({ sessions: far, settings: { sessions: true } }).items).toEqual([]);
  });
});

describe("daily recap", () => {
  it("waits for the recap time", () => {
    // 8 PM PHT is before the 12 AM recap.
    expect(build({ trades: [trade()] }).items).toEqual([]);
  });

  it("sums the trading day once the recap time has come", () => {
    const later = new Date("2026-11-25T16:30:00Z"); // 12:30 AM PHT, still the same trading day
    const trades = [
      trade({ id: "1", pnl: 150.5 }),
      trade({ id: "2", pnl: -50, openedAt: minutes(-30).toISOString() }),
    ];
    const items = buildNotifications({
      now: later,
      settings: DEFAULT_NOTIFICATION_SETTINGS,
      calendar: [],
      sessions: [],
      trades,
      accounts: [],
      payouts: [],
    }).items;
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ kind: "recap", tone: "profit", alert: true });
    expect(items[0]?.body).toBe("2 trades · +$100.50 · 1W 1L");
  });

  it("says nothing on a day without trades", () => {
    const later = new Date("2026-11-25T16:30:00Z");
    const result = buildNotifications({
      now: later,
      settings: DEFAULT_NOTIFICATION_SETTINGS,
      calendar: [],
      sessions: [],
      trades: [],
      accounts: [],
      payouts: [],
    });
    expect(result.items).toEqual([]);
  });
});

describe("rule breach", () => {
  it("lists today's broken trades, and only a fresh one pops up", () => {
    const fresh = trade({
      id: "f",
      rules: "broken",
      mistakes: ["FOMO"],
      pnl: -80,
      reviewedAt: minutes(-5).toISOString(),
    });
    const older = trade({ id: "o", rules: "broken", reviewedAt: minutes(-120).toISOString() });
    const items = build({ trades: [fresh, older] }).items;
    expect(items.map((i) => [i.id, i.alert])).toEqual([
      ["breach|f", true],
      ["breach|o", false],
    ]);
    expect(items[0]?.body).toBe("EURUSD #1 · FOMO · −$80");
  });

  it("ignores followed trades, trades of another day, and the off switch", () => {
    const old = trade({ rules: "broken", reviewedAt: "2026-11-20T12:00:00Z" });
    expect(build({ trades: [trade({ rules: "followed" }), old] }).items).toEqual([]);
    const broken = trade({ rules: "broken", reviewedAt: minutes(-5).toISOString() });
    expect(build({ trades: [broken], settings: { breach: false } }).items).toEqual([]);
  });
});

describe("account limits", () => {
  it("warns at 80% of the daily loss limit and says when it is hit", () => {
    const a = account({ dailyLossLimit: 1000 });
    const close = build({ accounts: [a], trades: [trade({ pnl: -850 })] }).items;
    expect(close[0]).toMatchObject({ kind: "limit", tone: "warning", alert: true });
    const hit = build({ accounts: [a], trades: [trade({ pnl: -1000 })] }).items;
    expect(hit[0]).toMatchObject({ tone: "danger" });
    expect(hit[0]?.title).toBe("Main: daily loss limit hit");
  });

  it("stays quiet below 80%, with no limit, and for yesterday's loss", () => {
    const a = account({ dailyLossLimit: 1000 });
    expect(build({ accounts: [a], trades: [trade({ pnl: -500 })] }).items).toEqual([]);
    expect(build({ accounts: [account()], trades: [trade({ pnl: -900 })] }).items).toEqual([]);
    const yesterday = trade({ pnl: -900, openedAt: "2026-11-23T12:00:00Z" });
    expect(build({ accounts: [a], trades: [yesterday] }).items).toEqual([]);
  });

  it("warns about the max drawdown, stronger as it is used up", () => {
    const near = account({ liquidationLevel: 9000, liquidationFloor: 9000, balance: 9150 });
    expect(build({ accounts: [near] }).items[0]).toMatchObject({ tone: "warning" });
    const gone = account({ liquidationLevel: 9000, liquidationFloor: 9000, balance: 9000 });
    expect(build({ accounts: [gone] }).items[0]).toMatchObject({ tone: "danger" });
  });

  it("skips accounts marked violated", () => {
    const a = account({
      liquidationLevel: 9000,
      liquidationFloor: 9000,
      balance: 9000,
      violated: true,
    });
    expect(build({ accounts: [a] }).items).toEqual([]);
  });
});

describe("order and time", () => {
  it("puts the most urgent first", () => {
    const calendar = [event({ at: minutes(10) })];
    const recap = trade({ rules: "broken", reviewedAt: minutes(-5).toISOString() });
    const kinds = build({
      calendar,
      trades: [recap],
      sessions: [{ key: "x", cityLabel: "X", minutesToOpen: 5, minutesToKillzone: null }],
      settings: { sessions: true },
    }).items.map((i) => i.tone);
    expect(kinds).toEqual(["danger", "danger", "info"]);
  });

  it("writes how long ago something was", () => {
    expect(timeAgo(minutes(0), NOW)).toBe("now");
    expect(timeAgo(minutes(-5), NOW)).toBe("5m ago");
    expect(timeAgo(minutes(-125), NOW)).toBe("2h ago");
    expect(timeAgo(minutes(-3000), NOW)).toBe("2d ago");
  });
});

describe("badge colour", () => {
  const item = (id: string, tone: AppNotification["tone"]): AppNotification => ({
    id,
    kind: "news",
    tone,
    title: id,
    body: "",
    at: NOW,
    alert: false,
  });
  const none = new Set<string>();

  it("is red when the latest unread one is bad, green when it is normal", () => {
    const items = [item("old-bad", "danger"), item("new-ok", "info")];
    expect(badgeTone(items, none, { "old-bad": 1, "new-ok": 2 })).toBe("good");
    expect(badgeTone(items, none, { "old-bad": 3, "new-ok": 2 })).toBe("bad");
  });

  it("counts a warning as bad and a winning recap as normal", () => {
    expect(badgeTone([item("w", "warning")], none, { w: 1 })).toBe("bad");
    expect(badgeTone([item("p", "profit")], none, { p: 1 })).toBe("good");
  });

  it("ignores what is already read, and has no colour when nothing is unread", () => {
    const items = [item("bad", "danger"), item("ok", "info")];
    expect(badgeTone(items, new Set(["bad"]), { bad: 9, ok: 1 })).toBe("good");
    expect(badgeTone(items, new Set(["bad", "ok"]), {})).toBeNull();
    expect(badgeTone([], none, {})).toBeNull();
  });

  it("lets the more urgent one win when they arrived together", () => {
    const items = [item("ok", "info"), item("bad", "danger")];
    expect(badgeTone(items, none, { ok: 5, bad: 5 })).toBe("bad");
  });
});

describe("killzone heads-up", () => {
  it("is a normal (green) notification, not a bad one", () => {
    const sessions = [
      { key: "london", cityLabel: "London", minutesToOpen: 12, minutesToKillzone: 12 },
    ];
    const items = build({ sessions, settings: { sessions: true } }).items;
    expect(items[0]?.tone).toBe("info");
  });
});

describe("bad or normal", () => {
  it("is bad for danger and warning, normal for info and profit", () => {
    expect(["danger", "warning", "info", "profit"].map((t) => isBadTone(t as never))).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });
});
