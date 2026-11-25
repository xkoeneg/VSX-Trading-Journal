import type { JournalColor } from "@/types/trading";
import type { StandardConcept, WikiEntry, WikiInput } from "@/types/wiki";

/** Shown first and in this order; any other category follows A to Z. */
export const BUILT_IN_CATEGORIES = [
  "PD Arrays",
  "Market Structure",
  "Terminology",
  "Execution Models",
] as const;

const BUILT_IN_COLOR: Record<string, JournalColor> = {
  "PD Arrays": "blue",
  "Market Structure": "purple",
  Terminology: "amber",
  "Execution Models": "green",
};
const BUILT_IN_CODE: Record<string, string> = {
  "PD Arrays": "PD",
  "Market Structure": "MS",
  Terminology: "TM",
  "Execution Models": "EM",
};
/** Colours for categories the user makes up (red stays out: it means a loss). */
const CUSTOM_COLORS: JournalColor[] = ["pink", "slate", "blue", "purple", "amber", "green"];

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** The same category always gets the same colour. */
export const categoryColor = (category: string): JournalColor =>
  BUILT_IN_COLOR[category] ?? CUSTOM_COLORS[hash(category) % CUSTOM_COLORS.length] ?? "slate";

export const emptyWiki = (category: string = BUILT_IN_CATEGORIES[0]): WikiInput => ({
  id: crypto.randomUUID(),
  title: "",
  category,
  content: "",
  contextNotes: "",
  keyRules: [],
  bestSession: "",
  timeframe: "",
  images: [],
  related: [],
  pinned: false,
});

export const wikiToInput = (e: WikiEntry): WikiInput => ({
  id: e.id,
  title: e.title,
  category: e.category,
  content: e.content,
  contextNotes: e.contextNotes,
  keyRules: e.keyRules,
  bestSession: e.bestSession,
  timeframe: e.timeframe,
  images: e.images,
  related: e.related,
  pinned: e.pinned,
});

/** Category names in tab order: the built-in four first, then the rest A to Z. */
export function categoryTabs(entries: readonly WikiEntry[]): string[] {
  const used = new Set(entries.map((e) => e.category).filter(Boolean));
  const extra = [...used].filter((c) => !(BUILT_IN_CATEGORIES as readonly string[]).includes(c));
  return [...BUILT_IN_CATEGORIES, ...extra.sort((a, b) => a.localeCompare(b))];
}

/**
 * A fixed catalogue code per concept ("PD·01"), counted over the WHOLE library in the order the
 * concepts were added, so a code never shifts when a filter or a search is on.
 */
export function entryCodes(entries: readonly WikiEntry[]): Map<string, string> {
  const counters = new Map<string, number>();
  const codes = new Map<string, string>();
  const ordered = [...entries].sort(
    (a, b) =>
      a.createdAt.localeCompare(b.createdAt) || a.position - b.position || a.id.localeCompare(b.id),
  );
  for (const e of ordered) {
    const abbr = BUILT_IN_CODE[e.category] ?? "GN";
    const n = (counters.get(abbr) ?? 0) + 1;
    counters.set(abbr, n);
    codes.set(e.id, `${abbr}·${String(n).padStart(2, "0")}`);
  }
  return codes;
}

/** Search (every word must match) then category; pinned first, then A to Z. */
export function filterWiki(
  entries: readonly WikiEntry[],
  category: string,
  query: string,
): WikiEntry[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  return entries
    .filter((e) => {
      if (category !== "All" && e.category !== category) return false;
      if (terms.length === 0) return true;
      const haystack = [
        e.title,
        e.content,
        e.contextNotes,
        e.category,
        e.bestSession,
        e.timeframe,
        ...e.keyRules,
      ]
        .join(" ")
        .toLowerCase();
      return terms.every((t) => haystack.includes(t));
    })
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.title.localeCompare(b.title));
}

/** Concepts linked from `entry` plus the ones that link to it, without doubles. */
export function relatedEntries(entry: WikiEntry, all: readonly WikiEntry[]): WikiEntry[] {
  return all.filter(
    (o) => o.id !== entry.id && (entry.related.includes(o.id) || o.related.includes(entry.id)),
  );
}

const norm = (s: string) => s.trim().toLowerCase();

/** The ready-made concepts the library doesn't have yet (matched by title). */
export function missingConcepts(
  entries: readonly WikiEntry[],
  standard: readonly StandardConcept[],
): StandardConcept[] {
  const have = new Set(entries.map((e) => norm(e.title)));
  return standard.filter((c) => !have.has(norm(c.title)));
}

/** Empty criteria rows are dropped on save. */
export const cleanRules = (rules: readonly string[]) =>
  rules.map((r) => r.trim()).filter((r) => r !== "");

export const WIKI_PAGE_SIZE = 8;

/** The first sentence of a text, cut to `max` characters with an ellipsis; "" for an empty text. */
export function summaryLine(text: string, max = 120): string {
  const first = (text.trim().split(/(?<=[.!?])\s/)[0] ?? "").replace(/\s+/g, " ");
  return first.length > max ? `${first.slice(0, max - 1).trimEnd()}…` : first;
}
