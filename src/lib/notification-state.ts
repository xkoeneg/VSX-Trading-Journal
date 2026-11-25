/**
 * What this browser has already seen. Kept only here (not synced): "read" is what the bell's badge
 * counts, "alerted" is what already popped up, so a reload never shows the same pop-up twice.
 */
const KEY = "vsx.notification-state";
const KEEP = 300;

export interface NotificationState {
  read: string[];
  alerted: string[];
  /** When each notification first showed up here (ms), so the bell knows which is the latest. */
  arrived: Record<string, number>;
}

const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

const times = (v: unknown): Record<string, number> => {
  const out: Record<string, number> = {};
  if (typeof v !== "object" || v === null || Array.isArray(v)) return out;
  for (const [id, ms] of Object.entries(v)) if (typeof ms === "number") out[id] = ms;
  return out;
};

export function loadNotificationState(): NotificationState {
  try {
    const json: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    const o = typeof json === "object" && json !== null ? (json as Record<string, unknown>) : {};
    return {
      read: strings(o["read"]),
      alerted: strings(o["alerted"]),
      arrived: times(o["arrived"]),
    };
  } catch {
    return { read: [], alerted: [], arrived: {} };
  }
}

/** The newest ids are kept; very old ones can't come back, so forgetting them is harmless. */
export function saveNotificationState(state: NotificationState): void {
  try {
    const newest = Object.entries(state.arrived)
      .sort((a, b) => b[1] - a[1])
      .slice(0, KEEP);
    const next = {
      read: state.read.slice(-KEEP),
      alerted: state.alerted.slice(-KEEP),
      arrived: Object.fromEntries(newest),
    };
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage can be blocked: the state then lasts until the page reloads.
  }
}

/** Notifications that come from the journal's own data: when that data changes they can go and come back. */
const FROM_JOURNAL = ["limit-", "breach|", "recap|"];

/**
 * Forgets the notifications of the journal's data (limits, rule breaks, the recap) that are gone,
 * so when the same thing happens again (a trade was deleted and the same one is logged again) it is
 * new again: unread, and it pops up. Others (news, sessions) are not touched: they can be missing
 * only because their calendar has not loaded yet. Returns null when nothing was forgotten.
 */
export function forgetCleared(
  state: NotificationState,
  liveIds: ReadonlySet<string>,
): NotificationState | null {
  const cleared = (id: string) => FROM_JOURNAL.some((p) => id.startsWith(p)) && !liveIds.has(id);
  const read = state.read.filter((id) => !cleared(id));
  const alerted = state.alerted.filter((id) => !cleared(id));
  const kept = Object.entries(state.arrived).filter(([id]) => !cleared(id));
  if (
    read.length === state.read.length &&
    alerted.length === state.alerted.length &&
    kept.length === Object.keys(state.arrived).length
  ) {
    return null;
  }
  return { read, alerted, arrived: Object.fromEntries(kept) };
}
