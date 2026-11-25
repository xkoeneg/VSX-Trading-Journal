import { NO_LOG, dayStatus, lifeStats, logOf, planFor, MAX_DAYS, MAX_TOKENS } from "@/lib/life";
import type { ChallengeConfig, DayLog, LifeState } from "@/types/life";

const withLog = (state: LifeState, day: string, change: (log: DayLog) => DayLog): LifeState => ({
  ...state,
  logs: { ...state.logs, [day]: change(state.logs[day] ?? NO_LOG) },
});

const toggled = (done: string[], id: string) =>
  done.includes(id) ? done.filter((x) => x !== id) : [...done, id];

/** Ticks or unticks one item on a day. */
export const toggleItem = (state: LifeState, day: string, id: string): LifeState =>
  withLog(state, day, (l) => ({ ...l, done: toggled(l.done, id) }));

/** Ticks everything a day asks for. */
export const completeAll = (state: LifeState, day: string): LifeState =>
  withLog(state, day, (l) => ({
    ...l,
    done: [...new Set([...l.done, ...planFor(state.config, day).ids])],
  }));

/**
 * Fixes a mistake on a FAILED day. The last missing item can't be ticked: a missed day only
 * turns green by spending a re-check token, never by editing the checklist. `blocked` says so.
 */
export function correctItem(
  state: LifeState,
  day: string,
  id: string,
): { state: LifeState; blocked: boolean } {
  const next = toggleItem(state, day, id);
  const plan = planFor(state.config, day);
  const wouldComplete = plan.ids.every((i) => logOf(next, day).done.includes(i));
  return wouldComplete ? { state, blocked: true } : { state: next, blocked: false };
}

/** Saves a failed day with a re-check token (and an optional note). Null when it isn't allowed. */
export function spendRecheck(
  state: LifeState,
  day: string,
  today: string,
  note: string,
): LifeState | null {
  if (dayStatus(state, day, today) !== "failed") return null;
  if (lifeStats(state, today).tokensLeft <= 0) return null;
  return withLog(state, day, (l) => ({ ...l, recheck: true, note: note.trim() || null }));
}

/** Takes a re-check back; the token is refunded because tokens are counted, not stored. */
export const undoRecheck = (state: LifeState, day: string): LifeState =>
  withLog(state, day, (l) => ({ ...l, recheck: false, note: null }));

/** The reason a day was missed, or the note of its re-check. */
export const setDayText = (
  state: LifeState,
  day: string,
  field: "reason" | "note",
  text: string,
): LifeState => withLog(state, day, (l) => ({ ...l, [field]: text.trim() || null }));

/** Trims the text; names and labels can't stay blank. */
export function cleanConfig(c: ChallengeConfig): ChallengeConfig {
  return {
    ...c,
    title: c.title.trim(),
    motto: c.motto.trim(),
    categories: c.categories
      .map((cat) => ({
        ...cat,
        label: cat.label.trim(),
        items: cat.items.map((i) => ({ ...i, text: i.text.trim() })).filter((i) => i.text !== ""),
      }))
      .filter((cat) => cat.label !== "" || cat.items.length > 0),
    weekly: c.weekly.map((i) => ({ ...i, text: i.text.trim() })).filter((i) => i.text !== ""),
  };
}

/** Why a setup can't be saved yet, or null. */
export function configError(c: ChallengeConfig): string | null {
  const clean = cleanConfig(c);
  if (clean.title === "") return "Give the challenge a name.";
  if (!Number.isInteger(c.durationDays) || c.durationDays < 1 || c.durationDays > MAX_DAYS)
    return `A challenge lasts 1 to ${MAX_DAYS} days.`;
  if (!Number.isInteger(c.recheckTokens) || c.recheckTokens < 0 || c.recheckTokens > MAX_TOKENS)
    return `Re-check tokens: 0 to ${MAX_TOKENS}.`;
  const items =
    clean.categories.reduce((n, cat) => n + cat.items.length, 0) +
    (clean.weeklyEnabled ? clean.weekly.length : 0);
  if (items > 0) return null;
  // Weekly routines are never required: a daily item in any category is enough.
  const empty = clean.categories[0];
  return empty
    ? `Add at least one item to “${empty.label || "your category"}”.`
    : "Add a category, then at least one item in it.";
}

/** A brand-new run from Day 1 today: progress is cleared, the user's presets are kept. */
export const startChallenge = (
  state: LifeState,
  config: ChallengeConfig,
  today: string,
): LifeState => ({
  config: cleanConfig(config),
  startDate: today,
  logs: {},
  presets: state.presets,
});

/** Changes the title, motto and routines of the running challenge; its progress stays. */
export const editChallenge = (state: LifeState, config: ChallengeConfig): LifeState => ({
  ...state,
  config: cleanConfig({
    ...config,
    durationDays: state.config.durationDays,
    recheckTokens: state.config.recheckTokens,
  }),
});

/** Wipes every day and restarts Day 1 today; the setup stays. */
export const resetProgress = (state: LifeState, today: string): LifeState => ({
  ...state,
  startDate: today,
  logs: {},
});
