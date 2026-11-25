import { useState } from "react";
import { rememberPreference, SYMBOL_PREFS_KEY as KEY } from "@/lib/preferences";

interface Prefs {
  /** Symbols you typed in yourself. */
  extras: string[];
  /** Symbols you removed from the list (trades that use them are untouched). */
  hidden: string[];
  defaultSymbol: string;
}

const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : [];

function load(): Prefs {
  const fallback: Prefs = { extras: [], hidden: [], defaultSymbol: "NQ" };
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    if (typeof raw !== "object" || raw === null) return fallback;
    const saved = raw as Record<string, unknown>;
    return {
      extras: strings(saved["extras"]),
      hidden: strings(saved["hidden"]),
      defaultSymbol: typeof saved["defaultSymbol"] === "string" ? saved["defaultSymbol"] : "NQ",
    };
  } catch {
    return fallback;
  }
}

/**
 * The symbol list's personal side: symbols you added, ones you removed, and the one a new trade
 * starts with. Remembered with your account (this browser keeps a copy).
 */
export function useSymbolPrefs() {
  const [prefs, setPrefs] = useState(load);
  const update = (next: Prefs) => {
    setPrefs(next);
    rememberPreference(KEY, JSON.stringify(next));
  };
  return {
    ...prefs,
    add: (symbol: string) =>
      update({
        ...prefs,
        extras: prefs.extras.includes(symbol) ? prefs.extras : [...prefs.extras, symbol],
        hidden: prefs.hidden.filter((s) => s !== symbol),
      }),
    remove: (symbol: string) =>
      update({
        ...prefs,
        extras: prefs.extras.filter((s) => s !== symbol),
        hidden: prefs.hidden.includes(symbol) ? prefs.hidden : [...prefs.hidden, symbol],
      }),
    restoreAll: () => update({ ...prefs, hidden: [] }),
    setDefault: (symbol: string) => update({ ...prefs, defaultSymbol: symbol }),
  };
}
