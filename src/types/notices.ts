export const NOTICE_TYPES = ["insight", "mistake"] as const;
/** "insight" = a price action insight (what works). "mistake" = an anti-mistake trap (what to avoid). */
export type NoticeType = (typeof NOTICE_TYPES)[number];

/** One extra block of a notice: its own title, note and pictures (paths in the `notice-images` bucket). */
export interface NoticePart {
  id: string;
  title: string;
  notes: string;
  images: string[];
}

/**
 * A market notice. Insights and traps share one shape: `headline` is the short line on the card
 * ("key takeaway" / "what happened"), `details` the full note. `fixHeadline` / `fixDetails` are the
 * trap's prevention rule (insights leave them empty). Optional DB fields are `null`.
 */
export interface MarketNotice {
  id: string;
  type: NoticeType;
  title: string;
  /** Insight only: Asia, London, New York, … */
  session: string | null;
  /** Insight only: the asset, e.g. "NQ Futures". */
  asset: string | null;
  /** Trap only: names from the user's own mistake pick-list. */
  tags: string[];
  headline: string;
  details: string;
  /** Trap only. */
  consequence: string;
  fixHeadline: string;
  fixDetails: string;
  /** Chart pictures in the order the user keeps them; the first is the card cover. */
  images: string[];
  parts: NoticePart[];
  position: number;
  createdAt: string;
}

/** What the form hands back (the form makes the id, because pictures are filed under the user). */
export type NoticeInput = Omit<MarketNotice, "position" | "createdAt">;

/** One row of the (visual only) economic calendar. */
/** Weekday in Philippine time (a Friday evening in New York is already Saturday morning in Manila). */
export type EconomicDay = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";

export interface EconomicEvent {
  id: string;
  /** Day of the week the row belongs to, in Philippine time. */
  day: EconomicDay;
  /** 12-hour clock in Philippine time, e.g. "8:30 PM". */
  time: string;
  currency: string;
  title: string;
  impact: "high" | "medium" | "low";
  actual: string | null;
  forecast: string | null;
  previous: string | null;
}

/** A session window in Philippine time, as minutes since PHT midnight. `closeMin` may pass 1440 (it crosses midnight). */
export interface PHTWindow {
  openMin: number;
  closeMin: number;
}

export type SessionCountry = "JP" | "GB" | "US";

export interface MarketSessionDef {
  key: string;
  name: string;
  cityLabel: string;
  /** Zone of the live clock shown on the card. */
  clockTimeZone: string;
  /** Zone whose daylight saving picks the window; null when the session has no DST. */
  dstTimeZone: string | null;
  summerWindow: PHTWindow;
  winterWindow: PHTWindow;
  killzoneWindow: PHTWindow;
  killzoneBadgeLabel: string;
  /** Whose public holidays close this session. */
  country: SessionCountry;
}

/** One public holiday from the Nager.Date API; `date` is "YYYY-MM-DD" in the holiday's own country. */
export interface PublicHoliday {
  date: string;
  localName: string;
  name: string;
}

export type SessionStatusKind = "weekend" | "holiday" | "open" | "closed";

export interface SessionStatus {
  kind: SessionStatusKind;
  inDST: boolean;
  window: PHTWindow;
  inKillzone: boolean;
  holiday: PublicHoliday | null;
  /** 0-100 of the window that has passed while open, else 0. */
  progress: number;
  /** Minutes until it closes (open), or until its next real opening (weekends and holidays skipped). */
  minutesLeft: number | null;
}
