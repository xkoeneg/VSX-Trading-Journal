import type { JournalColor } from "@/types/trading";

export const RULE_SEVERITIES = ["critical", "warning", "info"] as const;
export type RuleSeverity = (typeof RULE_SEVERITIES)[number];

/** How a rule is marked in its list: a coloured dot, its number, or its icon. */
export const RULE_BULLETS = ["bullet", "number", "icon"] as const;
export type RuleBullet = (typeof RULE_BULLETS)[number];

export const RULE_TEXT_SIZES = ["small", "normal", "large"] as const;
export type RuleTextSize = (typeof RULE_TEXT_SIZES)[number];

export const PILLARS_PER_ROW = [1, 2, 3] as const;
export type PillarsPerRow = (typeof PILLARS_PER_ROW)[number];

export type RuleIconKind = "icon" | "emoji";
export type PlaybookItemType = "rule" | "divider";

/** A group of rules ("Risk", "Execution", …). `icon` is a name from `playbook-icons`. */
export interface PlaybookPillar {
  id: string;
  name: string;
  color: JournalColor;
  icon: string;
  /** Where it sits among the pillars (0 = first). */
  position: number;
}

/**
 * One line under a pillar: a rule, or a divider that only carries a label (`title`). Dividers use
 * the same row, so rules and dividers share one order (`position`) inside their pillar.
 */
export interface PlaybookItem {
  id: string;
  pillarId: string;
  type: PlaybookItemType;
  title: string;
  /** The lesson learned, shown as small muted text under the title. */
  description: string | null;
  /** Optional free label, e.g. "Prop firm rule". */
  category: string | null;
  severity: RuleSeverity;
  iconKind: RuleIconKind;
  /** An icon name (`iconKind` "icon") or an emoji; null = the pillar's icon. */
  iconValue: string | null;
  color: JournalColor;
  bullet: RuleBullet;
  textSize: RuleTextSize;
  position: number;
}

/** One step of a strategy's entry criteria, with its own pictures (paths in the storage bucket). */
export interface StrategyStep {
  id: string;
  title: string;
  notes: string;
  images: string[];
}

/** A trading model: what the setup looks like (example pictures) and the steps to take it. */
export interface PlaybookStrategy {
  id: string;
  title: string;
  summary: string | null;
  /** Pictures of examples, in the order the user keeps them; the first is the cover. */
  images: string[];
  /** What the examples are for: the first thing to read, shown under the pictures (not the summary). */
  exampleNotes: string | null;
  steps: StrategyStep[];
  position: number;
}

/** What the strategy form hands back (the form makes the id, because pictures are filed under it). */
export type StrategyInput = Omit<PlaybookStrategy, "position">;

/** A line of the Daily Creed. */
export interface CreedQuote {
  id: string;
  text: string;
  tag: string;
}

/** One line of the pre-session protocol ("Check the calendar"). */
export interface ProtocolItem {
  id: string;
  label: string;
}

/** The user's one settings row: the layout, their own creed quotes and their protocol. */
export interface PlaybookSettings {
  pillarsPerRow: PillarsPerRow;
  quotes: CreedQuote[];
  protocolItems: ProtocolItem[];
  /** The day (YYYY-MM-DD) `protocolDone` belongs to; another day means nothing is ticked yet. */
  protocolDay: string | null;
  protocolDone: string[];
}

/** What the user fills in for a pillar (the rest is filled in by the system). */
export type PillarInput = Pick<PlaybookPillar, "name" | "color" | "icon">;
/** What the user fills in for a rule or divider (id and position are filled in by the system). */
export type ItemInput = Omit<PlaybookItem, "id" | "position">;
