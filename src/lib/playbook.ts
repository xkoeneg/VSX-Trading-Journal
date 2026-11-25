import type { JournalColor } from "@/types/trading";
import type {
  ItemInput,
  PillarInput,
  PlaybookItem,
  RuleBullet,
  RuleIconKind,
  RuleSeverity,
  RuleTextSize,
} from "@/types/playbook";

export const SEVERITY_LABEL: Record<RuleSeverity, string> = {
  critical: "Critical",
  warning: "Important",
  info: "Guideline",
};

/** A severity wears the same tinted chip as the journal colours. */
export const SEVERITY_COLOR: Record<RuleSeverity, JournalColor> = {
  critical: "red",
  warning: "amber",
  info: "blue",
};

export const BULLET_LABEL: Record<RuleBullet, string> = {
  bullet: "Dot",
  number: "Numbered",
  icon: "Icon",
};

export const TEXT_SIZE_LABEL: Record<RuleTextSize, string> = {
  small: "Small",
  normal: "Normal",
  large: "Large",
};

/** What "Start with 3 pillars" creates. */
export const STARTER_PILLARS: readonly PillarInput[] = [
  { name: "Risk", color: "red", icon: "ShieldAlert" },
  { name: "Execution", color: "blue", icon: "Crosshair" },
  { name: "Psychology", color: "purple", icon: "Brain" },
];

/** The next free place at the end of a list. */
export const nextPosition = (list: readonly { position: number }[]) =>
  list.reduce((max, entry) => Math.max(max, entry.position + 1), 0);

export const byPosition = (
  a: { position: number; id: string },
  b: { position: number; id: string },
) => a.position - b.position || a.id.localeCompare(b.id);

/** The rules and dividers of every pillar, each list in the order the user keeps it. */
export function groupItems(items: readonly PlaybookItem[]): Map<string, PlaybookItem[]> {
  const groups = new Map<string, PlaybookItem[]>();
  for (const item of [...items].sort(byPosition)) {
    const list = groups.get(item.pillarId);
    if (list === undefined) groups.set(item.pillarId, [item]);
    else list.push(item);
  }
  return groups;
}

export const ruleCount = (items: readonly PlaybookItem[]) =>
  items.filter((item) => item.type === "rule").length;

/** The number of each rule inside its pillar. It starts again after every divider; dividers get none. */
export function ruleNumbers(items: readonly PlaybookItem[]): Map<string, number> {
  const numbers = new Map<string, number>();
  let n = 0;
  for (const item of items) {
    if (item.type === "divider") {
      n = 0;
      continue;
    }
    n += 1;
    numbers.set(item.id, n);
  }
  return numbers;
}

export const dividerInput = (pillarId: string): ItemInput => ({
  pillarId,
  type: "divider",
  title: "",
  description: null,
  category: null,
  severity: "info",
  iconKind: "icon",
  iconValue: null,
  color: "none",
  bullet: "bullet",
  textSize: "normal",
});

/** The rule form's fields as text, before they are checked and saved. */
export interface RuleDraft {
  pillarId: string;
  title: string;
  description: string;
  category: string;
  severity: RuleSeverity;
  iconKind: RuleIconKind;
  iconValue: string | null;
  color: JournalColor;
  bullet: RuleBullet;
  textSize: RuleTextSize;
}

export const newRuleDraft = (pillarId: string): RuleDraft => ({
  pillarId,
  title: "",
  description: "",
  category: "",
  severity: "warning",
  iconKind: "icon",
  iconValue: null,
  color: "none",
  bullet: "bullet",
  textSize: "normal",
});

export const draftFromItem = (item: PlaybookItem): RuleDraft => ({
  pillarId: item.pillarId,
  title: item.title,
  description: item.description ?? "",
  category: item.category ?? "",
  severity: item.severity,
  iconKind: item.iconKind,
  iconValue: item.iconValue,
  color: item.color,
  bullet: item.bullet,
  textSize: item.textSize,
});

/** A rule needs a pillar and a title; everything else is optional. */
export const isDraftReady = (draft: RuleDraft) =>
  draft.pillarId !== "" && draft.title.trim() !== "";

const orNull = (text: string) => {
  const trimmed = text.trim();
  return trimmed === "" ? null : trimmed;
};

export const inputFromDraft = (draft: RuleDraft): ItemInput => ({
  pillarId: draft.pillarId,
  type: "rule",
  title: draft.title.trim(),
  description: orNull(draft.description),
  category: orNull(draft.category),
  severity: draft.severity,
  iconKind: draft.iconKind,
  iconValue: draft.iconValue,
  color: draft.color,
  bullet: draft.bullet,
  textSize: draft.textSize,
});
