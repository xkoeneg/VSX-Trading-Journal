/** Heads-up times (minutes before a news release or a session) the person can pick. */
export const LEAD_MINUTES = [5, 15, 30] as const;
export type LeadMinutes = (typeof LEAD_MINUTES)[number];

/** When the daily recap comes, as an hour of Philippine time (9 PM, 12 AM, 4 AM). */
export const RECAP_HOURS = [21, 0, 4] as const;
export type RecapHour = (typeof RECAP_HOURS)[number];

export type NewsCurrency = "USD" | "all";

/** Which notifications are on. Kept with the other personal settings (it follows the account). */
export interface NotificationSettings {
  /** Today's high impact news, and a heads-up before each release. */
  news: boolean;
  newsCurrency: NewsCurrency;
  /** A heads-up before a market session or its killzone starts. */
  sessions: boolean;
  recap: boolean;
  recapHour: RecapHour;
  /** A trade was marked as breaking the rules. */
  breach: boolean;
  /** An account is close to (or past) its daily loss limit or its max drawdown. */
  limits: boolean;
  /** How early the news and session heads-ups come. */
  lead: LeadMinutes;
  /** Also show a desktop notification while this tab is in the background. */
  desktop: boolean;
}

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  news: true,
  newsCurrency: "USD",
  sessions: false,
  recap: true,
  recapHour: 0,
  breach: true,
  limits: true,
  lead: 15,
  desktop: false,
};

const bool = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);
const oneOf = <T extends string | number>(list: readonly T[], v: unknown, fallback: T): T =>
  list.find((x) => x === v) ?? fallback;

/** Reads the saved text. Anything missing or wrong falls back to its default, so it never throws. */
export function parseNotificationSettings(raw: string | null): NotificationSettings {
  const d = DEFAULT_NOTIFICATION_SETTINGS;
  let json: unknown = null;
  try {
    json = raw === null ? null : JSON.parse(raw);
  } catch {
    json = null;
  }
  const o = typeof json === "object" && json !== null ? (json as Record<string, unknown>) : {};
  return {
    news: bool(o["news"], d.news),
    newsCurrency: oneOf(["USD", "all"] as const, o["newsCurrency"], d.newsCurrency),
    sessions: bool(o["sessions"], d.sessions),
    recap: bool(o["recap"], d.recap),
    recapHour: oneOf(RECAP_HOURS, o["recapHour"], d.recapHour),
    breach: bool(o["breach"], d.breach),
    limits: bool(o["limits"], d.limits),
    lead: oneOf(LEAD_MINUTES, o["lead"], d.lead),
    desktop: bool(o["desktop"], d.desktop),
  };
}

export const serializeNotificationSettings = (s: NotificationSettings): string => JSON.stringify(s);
