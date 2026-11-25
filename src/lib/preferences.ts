/**
 * Small personal settings that live in this browser for speed and are also saved in the database
 * (`user_profile.preferences`), so they follow the person to another browser and go into a backup.
 * Every value is the exact text kept in localStorage under its key.
 */
export const BROKER_TIME_KEY = "vsx.broker-time";
export const SYMBOL_PREFS_KEY = "vsx.symbol-prefs";
export const CALENDAR_SOURCE_KEY = "vsx.economic-calendar-source";
/** Which notifications are on (one JSON text, see `lib/notification-settings.ts`). */
export const NOTIFICATIONS_KEY = "vsx.notifications";

export const PREFERENCE_KEYS = [
  BROKER_TIME_KEY,
  SYMBOL_PREFS_KEY,
  CALENDAR_SOURCE_KEY,
  NOTIFICATIONS_KEY,
] as const;

export type Preferences = Record<string, string>;

/** Fired on `window` when a preference is changed here (the sync saves it to the database). */
export const PREFERENCE_CHANGED = "vsx:preference";
/** Fired when the calendar source is changed by something other than the picker (a sync, a restore). */
export const CALENDAR_SOURCE_EVENT = "vsx:calendar-source";
/** Fired when the notification settings change (picked in Settings, or a sync / restore). */
export const NOTIFICATIONS_EVENT = "vsx:notifications";

const isKnown = (key: string) => (PREFERENCE_KEYS as readonly string[]).includes(key);

/** Keeps only the known keys with text values (whatever the database or a file holds). */
export function cleanPreferences(raw: unknown): Preferences {
  const out: Preferences = {};
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return out;
  for (const [key, value] of Object.entries(raw)) {
    if (isKnown(key) && typeof value === "string") out[key] = value;
  }
  return out;
}

export function readLocalPreferences(): Preferences {
  const out: Preferences = {};
  try {
    for (const key of PREFERENCE_KEYS) {
      const value = window.localStorage.getItem(key);
      if (value !== null) out[key] = value;
    }
  } catch {
    // Storage can be blocked: then there is nothing local to read.
  }
  return out;
}

/** Puts saved preferences into this browser (e.g. ones saved from another browser, or a restore). */
export function writeLocalPreferences(prefs: Preferences): void {
  try {
    for (const [key, value] of Object.entries(cleanPreferences(prefs))) {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Storage can be blocked; the screens then keep what they have until reload.
  }
  window.dispatchEvent(new Event(CALENDAR_SOURCE_EVENT));
  window.dispatchEvent(new Event(NOTIFICATIONS_EVENT));
}

/** A preference was changed by the person: keep it here and tell the sync to save it. */
export function rememberPreference(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked; the choice then lasts until the page reloads.
  }
  window.dispatchEvent(new CustomEvent(PREFERENCE_CHANGED, { detail: { key, value } }));
}

export const samePreferences = (a: Preferences, b: Preferences): boolean => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) if (a[key] !== b[key]) return false;
  return true;
};
