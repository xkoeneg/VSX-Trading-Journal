import type { ChallengeConfig, ChallengePreset, Weekday } from "@/types/life";
import type { JournalColor } from "@/types/trading";

/** A ready-made setup, written without ids: ids are made when one is loaded. */
interface Template {
  id: string;
  name: string;
  motto: string;
  durationDays: number;
  recheckTokens: number;
  categories: { label: string; color: JournalColor; icon: string; items: string[] }[];
  weekly: { text: string; days: Weekday[] }[];
}

/** The starting points offered in "Load preset". */
export const BUILT_IN_PRESETS: readonly Template[] = [
  {
    id: "monk-mode",
    name: "Monk Mode",
    motto: "Discipline is the bridge between goals and results.",
    durationDays: 30,
    recheckTokens: 2,
    categories: [
      {
        label: "Morning",
        color: "amber",
        icon: "Sun",
        items: ["Up on time", "Cold shower", "No phone for the first hour"],
      },
      { label: "Body", color: "green", icon: "Dumbbell", items: ["Workout", "8,000 steps"] },
      { label: "Mind", color: "purple", icon: "Brain", items: ["Read 10 pages", "Meditate"] },
      {
        label: "Trading",
        color: "blue",
        icon: "Target",
        items: ["Pre-market routine", "Followed my rules", "Journal the session"],
      },
    ],
    weekly: [
      { text: "Weekly review", days: ["Sun"] },
      { text: "Meal prep", days: ["Sun", "Wed"] },
    ],
  },
  {
    id: "trader-reset",
    name: "Trader Reset",
    motto: "Fewer trades, better trades.",
    durationDays: 21,
    recheckTokens: 1,
    categories: [
      {
        label: "Sleep",
        color: "slate",
        icon: "Moon",
        items: ["In bed before midnight", "No screens in bed"],
      },
      {
        label: "Focus",
        color: "blue",
        icon: "Target",
        items: ["Pre-market plan", "Stopped at my daily limit"],
      },
    ],
    weekly: [{ text: "Review the week's trades", days: ["Sat"] }],
  },
  {
    id: "iron-discipline",
    name: "Iron Discipline",
    motto: "No days off. No excuses.",
    durationDays: 75,
    recheckTokens: 0,
    categories: [
      { label: "Body", color: "red", icon: "Dumbbell", items: ["Workout", "Two litres of water"] },
      { label: "Mind", color: "purple", icon: "BookOpen", items: ["Read 10 pages", "Journal"] },
      { label: "Trading", color: "blue", icon: "ShieldCheck", items: ["Followed my rules"] },
    ],
    weekly: [],
  },
  {
    id: "foundation",
    name: "Foundation",
    motto: "Small habits, held for a long time.",
    durationDays: 100,
    recheckTokens: 5,
    categories: [
      {
        label: "Daily",
        color: "green",
        icon: "ListChecks",
        items: ["Sleep 7+ hours", "Move for 30 minutes", "Plan tomorrow"],
      },
    ],
    weekly: [{ text: "Plan the week", days: ["Sun"] }],
  },
];

const newId = () => crypto.randomUUID();

/** A setup from a template, with fresh ids; every item counts from `today`. */
export function configFromTemplate(t: Template, today: string): ChallengeConfig {
  return {
    title: t.name,
    motto: t.motto,
    durationDays: t.durationDays,
    recheckTokens: t.recheckTokens,
    categories: t.categories.map((c) => ({
      id: newId(),
      label: c.label,
      color: c.color,
      iconKind: "icon",
      iconValue: c.icon,
      items: c.items.map((text) => ({ id: newId(), text, since: today })),
    })),
    weeklyEnabled: t.weekly.length > 0,
    weekly: t.weekly.map((w) => ({ id: newId(), text: w.text, days: w.days, since: today })),
  };
}

/** The same setup with fresh ids, so a loaded preset never shares ids with an earlier run. */
export const copyConfig = (c: ChallengeConfig, today: string): ChallengeConfig => ({
  ...c,
  categories: c.categories.map((cat) => ({
    ...cat,
    id: newId(),
    items: cat.items.map((i) => ({ ...i, id: newId(), since: today })),
  })),
  weekly: c.weekly.map((i) => ({ ...i, id: newId(), since: today })),
});

export const presetFromConfig = (name: string, config: ChallengeConfig): ChallengePreset => ({
  id: newId(),
  name: name.trim(),
  config,
});

/** The saved preset that has the same name (case aside), so saving can offer to overwrite it. */
export const findPresetByName = (presets: readonly ChallengePreset[], name: string) =>
  presets.find((p) => p.name.toLowerCase() === name.trim().toLowerCase());
