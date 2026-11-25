import {
  cycleStartOf,
  dailyLoss,
  drawdownUsage,
  tradingDayIndex,
  tradingDayLabel,
} from "@/lib/account";
import {
  countdown,
  dayKeyPHT,
  highImpactToday,
  timePHT,
  type CalendarEvent,
} from "@/lib/economic-calendar";
import { formatPercent, formatUsd } from "@/lib/format";
import type { NotificationSettings } from "@/lib/notification-settings";
import {
  MARKET_SESSIONS,
  formatLeft,
  getMinutesSinceMidnight,
  localDateAndWeekday,
  sessionStatus,
} from "@/lib/market-sessions";
import { DEFAULT_DAILY_RESET_HOUR, type Account, type Payout } from "@/types/account";
import type { MarketSessionDef, PublicHoliday, SessionCountry } from "@/types/notices";
import type { Trade } from "@/types/trading";

export type NotificationKind = "news" | "session" | "recap" | "breach" | "limit";
export type NotificationTone = "danger" | "warning" | "profit" | "info";

export interface AppNotification {
  /** Stable for the same event, so it is read / shown once per browser. */
  id: string;
  kind: NotificationKind;
  tone: NotificationTone;
  title: string;
  body: string;
  /** When it happens or happened: sorts the list and gives "in 12m" / "5m ago". */
  at: Date;
  /** Also pop up (toast, or a desktop notification) the first time it appears. */
  alert: boolean;
}

/** The pinned "High impact today" line at the top of the bell. */
export interface HighImpactSummary {
  count: number;
  next: CalendarEvent | null;
  currency: "USD" | "all";
}

/** How far a session is from opening and from its killzone, in minutes (null = not soon / closed day). */
export interface SessionTiming {
  key: string;
  cityLabel: string;
  minutesToOpen: number | null;
  minutesToKillzone: number | null;
}

export interface NotificationContext {
  now: Date;
  settings: NotificationSettings;
  /** null while the calendar is loading or unavailable. */
  calendar: CalendarEvent[] | null;
  sessions: SessionTiming[];
  trades: Trade[];
  accounts: Account[];
  payouts: Payout[];
}

export interface NotificationResult {
  items: AppNotification[];
  highImpact: HighImpactSummary | null;
}

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
/** Event-driven alerts (a rule break) only pop up when they are this fresh. */
const FRESH_MS = 15 * MINUTE;
const LIMIT_WARNING = 80;

// ---- Sessions -------------------------------------------------------------------------------

type Holidays = Partial<Record<SessionCountry, readonly PublicHoliday[]>>;

/** Minutes until the session's killzone next starts, skipping its city's weekends and holidays. */
function minutesToKillzoneStart(
  def: MarketSessionDef,
  now: Date,
  holidays: Holidays,
): number | null {
  const [y = 0, m = 1, d = 1] = localDateAndWeekday("Asia/Manila", now)
    .dateStr.split("-")
    .map(Number);
  const closedDays = holidays[def.country] ?? [];
  for (let k = 0; k < 3; k++) {
    // The killzone's start on PHT day + k (PHT is UTC+8 all year).
    const start = Date.UTC(y, m - 1, d + k) + def.killzoneWindow.openMin * MINUTE - 8 * 60 * MINUTE;
    if (start <= now.getTime()) continue;
    const local = localDateAndWeekday(def.clockTimeZone, new Date(start));
    if (local.weekday === 0 || local.weekday === 6) continue;
    if (closedDays.some((h) => h.date === local.dateStr)) continue;
    return (start - now.getTime()) / MINUTE;
  }
  return null;
}

/** Where each session stands against the clock (the bell turns this into heads-ups). */
export function sessionTimings(now: Date, holidays: Holidays): SessionTiming[] {
  return MARKET_SESSIONS.map((def) => {
    const status = sessionStatus(def, now, holidays);
    return {
      key: def.key,
      cityLabel: def.cityLabel,
      minutesToOpen: status.kind === "open" ? null : status.minutesLeft,
      minutesToKillzone: minutesToKillzoneStart(def, now, holidays),
    };
  });
}

// ---- The list -------------------------------------------------------------------------------

const RANK: Record<NotificationTone, number> = { danger: 0, warning: 1, profit: 2, info: 3 };

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function newsItems({ now, settings, calendar }: NotificationContext): AppNotification[] {
  if (!settings.news || calendar === null) return [];
  const limit = settings.lead * MINUTE;
  return calendar.flatMap((e) => {
    if (e.impact !== "high" || e.at === null) return [];
    if (settings.newsCurrency !== "all" && e.currency !== settings.newsCurrency) return [];
    const wait = e.at.getTime() - now.getTime();
    if (wait <= 0 || wait > limit) return [];
    return [
      {
        id: `news|${e.id}`,
        kind: "news" as const,
        tone: "danger" as const,
        title: e.currency === "" ? e.title : `${e.currency} ${e.title}`,
        body: `High impact · ${timePHT(e.at)} PHT · ${countdown(e.at, now).toLowerCase()}`,
        at: e.at,
        alert: true,
      },
    ];
  });
}

function sessionItems({ now, settings, sessions }: NotificationContext): AppNotification[] {
  if (!settings.sessions) return [];
  const day = dayKeyPHT(now);
  const items: AppNotification[] = [];
  for (const s of sessions) {
    const kz = s.minutesToKillzone;
    const open = s.minutesToOpen;
    const kzSoon = kz !== null && kz <= settings.lead;
    if (kzSoon) {
      const at = new Date(now.getTime() + kz * MINUTE);
      items.push({
        id: `killzone|${s.key}|${dayKeyPHT(at)}`,
        kind: "session",
        tone: "info",
        title: `${s.cityLabel} killzone`,
        body: `Starts in ${formatLeft(Math.ceil(kz))} · ${timePHT(at)} PHT`,
        at,
        alert: true,
      });
    }
    // The killzone often starts together with the session: one heads-up is enough then.
    const sameTime = kzSoon && open !== null && Math.abs(open - kz) < 1;
    if (open !== null && open <= settings.lead && !sameTime) {
      const at = new Date(now.getTime() + open * MINUTE);
      items.push({
        id: `session|${s.key}|${day}|${dayKeyPHT(at)}`,
        kind: "session",
        tone: "info",
        title: `${s.cityLabel} session`,
        body: `Opens in ${formatLeft(Math.ceil(open))} · ${timePHT(at)} PHT`,
        at,
        alert: true,
      });
    }
  }
  return items;
}

/** Start of a trading day, as a time (the day runs from the reset hour to the next one). */
const dayStartOf = (index: number, resetHour: number) =>
  index * DAY - (8 - resetHour) * 60 * MINUTE;

function recapItem({ now, settings, trades }: NotificationContext): AppNotification[] {
  if (!settings.recap) return [];
  const index = tradingDayIndex(now.getTime(), DEFAULT_DAILY_RESET_HOUR);
  const nowInto =
    (getMinutesSinceMidnight("Asia/Manila", now) - DEFAULT_DAILY_RESET_HOUR * 60 + 1440) % 1440;
  const recapInto = (settings.recapHour * 60 - DEFAULT_DAILY_RESET_HOUR * 60 + 1440) % 1440;
  if (nowInto < recapInto) return [];

  const today = trades.filter(
    (t) => tradingDayIndex(Date.parse(t.openedAt), DEFAULT_DAILY_RESET_HOUR) === index,
  );
  if (today.length === 0) return [];
  const net = today.reduce((sum, t) => sum + t.pnl, 0);
  const wins = today.filter((t) => t.pnl > 0).length;
  const losses = today.filter((t) => t.pnl < 0).length;
  const at = new Date(dayStartOf(index, DEFAULT_DAILY_RESET_HOUR) + recapInto * MINUTE);
  return [
    {
      id: `recap|${index}`,
      kind: "recap",
      tone: net >= 0 ? "profit" : "danger",
      title: `Daily recap · ${tradingDayLabel(index)}`,
      body: `${plural(today.length, "trade", "trades")} · ${formatUsd(net, { showSign: true, decimals: 2 })} · ${wins}W ${losses}L`,
      at,
      alert: now.getTime() - at.getTime() <= 30 * MINUTE,
    },
  ];
}

function breachItems({ now, settings, trades }: NotificationContext): AppNotification[] {
  if (!settings.breach) return [];
  const index = tradingDayIndex(now.getTime(), DEFAULT_DAILY_RESET_HOUR);
  return trades.flatMap((t) => {
    if (t.rules !== "broken") return [];
    const at = new Date(t.reviewedAt ?? t.openedAt);
    if (tradingDayIndex(at.getTime(), DEFAULT_DAILY_RESET_HOUR) !== index) return [];
    const mistakes = t.mistakes.slice(0, 2).join(", ");
    return [
      {
        id: `breach|${t.id}`,
        kind: "breach" as const,
        tone: "danger" as const,
        title: "Rule broken",
        body: [`${t.symbol} #${t.tradeNumber}`, mistakes, formatUsd(t.pnl, { showSign: true })]
          .filter((part) => part !== "")
          .join(" · "),
        at,
        alert: now.getTime() - at.getTime() <= FRESH_MS,
      },
    ];
  });
}

function limitItems({ now, settings, trades, accounts, payouts }: NotificationContext) {
  if (!settings.limits) return [];
  const items: AppNotification[] = [];
  for (const a of accounts) {
    if (a.violated) continue;
    const mine = trades.filter((t) => t.accountId === a.id);
    const last = mine.reduce((max, t) => Math.max(max, Date.parse(t.openedAt)), 0);
    const at = new Date(last > 0 ? last : now.getTime());

    const dayIndex = tradingDayIndex(now.getTime(), a.dailyResetHour);
    const daily = dailyLoss(a, trades, cycleStartOf(a.id, payouts));
    if (
      daily !== null &&
      daily.latestDay === tradingDayLabel(dayIndex) &&
      daily.usage >= LIMIT_WARNING
    ) {
      const hit = daily.usage >= 100;
      items.push({
        id: `limit-daily|${a.id}|${dayIndex}|${hit ? "hit" : "close"}`,
        kind: "limit",
        tone: hit ? "danger" : "warning",
        title: `${a.name}: ${hit ? "daily loss limit hit" : "close to the daily loss limit"}`,
        body: hit
          ? `Lost ${formatUsd(daily.latestLoss, { decimals: 2 })} of ${formatUsd(daily.limit)} today`
          : `${formatPercent(daily.usage, 0)} of ${formatUsd(daily.limit)} used today`,
        at,
        alert: true,
      });
    }

    const usage = drawdownUsage(a);
    if (usage !== null && usage >= LIMIT_WARNING) {
      const bucket = usage >= 100 ? 100 : usage >= 90 ? 90 : LIMIT_WARNING;
      items.push({
        id: `limit-drawdown|${a.id}|${bucket}`,
        kind: "limit",
        tone: bucket === 100 ? "danger" : "warning",
        title: `${a.name}: ${bucket === 100 ? "max drawdown reached" : "close to max drawdown"}`,
        body: `${formatPercent(usage, 0)} of the allowed drawdown used`,
        at,
        alert: true,
      });
    }
  }
  return items;
}

/**
 * Everything the bell shows right now, worked out from the settings, the clock and the journal's
 * own data (nothing is stored): red-folder news and session heads-ups, the day's recap, rule
 * breaks and account limits. Most urgent first, then newest. Pure, so it is easy to test.
 */
export function buildNotifications(ctx: NotificationContext): NotificationResult {
  const items = [
    ...newsItems(ctx),
    ...sessionItems(ctx),
    ...limitItems(ctx),
    ...breachItems(ctx),
    ...recapItem(ctx),
  ].sort((a, b) => RANK[a.tone] - RANK[b.tone] || b.at.getTime() - a.at.getTime());

  const highImpact =
    ctx.settings.news && ctx.calendar !== null
      ? {
          ...highImpactToday(ctx.calendar, ctx.now, ctx.settings.newsCurrency),
          currency: ctx.settings.newsCurrency,
        }
      : null;
  return { items, highImpact };
}

/** "5m ago", "2h ago", "3d ago"; "now" for less than a minute. */
export function timeAgo(at: Date, now: Date): string {
  const minutes = Math.floor((now.getTime() - at.getTime()) / MINUTE);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
}

const BAD: ReadonlySet<NotificationTone> = new Set(["danger", "warning"]);

/** A bad thing (red: news, a rule break, a limit, a losing recap) as opposed to a normal one (green). */
export const isBadTone = (tone: NotificationTone): boolean => BAD.has(tone);

/**
 * The colour of the bell's badge: "bad" (red) when the LATEST unread notification is a bad thing
 * (news, a rule break, a limit, a losing recap), "good" (green) when it is a normal one (a session
 * starting, a winning recap). "Latest" is the one that arrived last; the more urgent wins a tie.
 * null when nothing is unread.
 */
export function badgeTone(
  items: readonly AppNotification[],
  read: ReadonlySet<string>,
  arrived: Readonly<Record<string, number>>,
): "bad" | "good" | null {
  let latest: AppNotification | null = null;
  for (const item of items) {
    if (read.has(item.id)) continue;
    if (latest === null) {
      latest = item;
      continue;
    }
    const a = arrived[item.id] ?? 0;
    const b = arrived[latest.id] ?? 0;
    if (a > b || (a === b && RANK[item.tone] < RANK[latest.tone])) latest = item;
  }
  return latest === null ? null : BAD.has(latest.tone) ? "bad" : "good";
}
