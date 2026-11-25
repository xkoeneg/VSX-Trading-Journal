import {
  PILLARS_PER_ROW,
  RULE_BULLETS,
  RULE_SEVERITIES,
  RULE_TEXT_SIZES,
  type CreedQuote,
  type PillarsPerRow,
  type PlaybookItem,
  type PlaybookItemType,
  type PlaybookPillar,
  type PlaybookSettings,
  type PlaybookStrategy,
  type ProtocolItem,
  type RuleIconKind,
  type StrategyStep,
} from "@/types/playbook";
import { JOURNAL_COLORS, type JournalColor } from "@/types/trading";

/** Row shapes of the `playbook_*` tables (see supabase/playbook.sql and playbook-strategies.sql). */
export interface PlaybookPillarRow {
  id: string;
  name: string;
  color: string;
  icon: string;
  position: number;
}

export interface PlaybookItemRow {
  id: string;
  pillar_id: string;
  item_type: string;
  title: string;
  description: string | null;
  category: string | null;
  severity: string;
  icon_kind: string;
  icon_value: string | null;
  color: string;
  bullet_style: string;
  text_size: string;
  position: number;
}

export interface PlaybookStrategyRow {
  id: string;
  title: string;
  summary: string | null;
  images: unknown;
  example_notes: string | null;
  steps: unknown;
  position: number;
}

export interface PlaybookSettingsRow {
  pillars_per_row: number;
  quotes: unknown;
  protocol_items: unknown;
  protocol_day: string | null;
  protocol_done: unknown;
}

/** A value this version doesn't know shows as the fallback instead of breaking the page. */
const oneOf = <T extends string>(value: string, allowed: readonly T[], fallback: T): T =>
  (allowed as readonly string[]).includes(value) ? (value as T) : fallback;

const colorOf = (value: string): JournalColor => oneOf(value, JOURNAL_COLORS, "none");

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const text = (value: unknown) => (typeof value === "string" ? value : "");

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];

/** The records of a saved JSON list, skipping anything that isn't one. */
const records = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.filter(isRecord) : [];

export const pillarFromRow = (row: PlaybookPillarRow): PlaybookPillar => ({
  id: row.id,
  name: row.name,
  color: colorOf(row.color),
  icon: row.icon,
  position: row.position,
});

/** `user_id` is not sent: the database fills it with the signed-in user. */
export const pillarToRow = (pillar: PlaybookPillar): PlaybookPillarRow => ({
  id: pillar.id,
  name: pillar.name,
  color: pillar.color,
  icon: pillar.icon,
  position: pillar.position,
});

export const itemFromRow = (row: PlaybookItemRow): PlaybookItem => ({
  id: row.id,
  pillarId: row.pillar_id,
  type: oneOf<PlaybookItemType>(row.item_type, ["rule", "divider"], "rule"),
  title: row.title,
  description: row.description,
  category: row.category,
  severity: oneOf(row.severity, RULE_SEVERITIES, "warning"),
  iconKind: oneOf<RuleIconKind>(row.icon_kind, ["icon", "emoji"], "icon"),
  iconValue: row.icon_value,
  color: colorOf(row.color),
  bullet: oneOf(row.bullet_style, RULE_BULLETS, "bullet"),
  textSize: oneOf(row.text_size, RULE_TEXT_SIZES, "normal"),
  position: row.position,
});

export const itemToRow = (item: PlaybookItem): PlaybookItemRow => ({
  id: item.id,
  pillar_id: item.pillarId,
  item_type: item.type,
  title: item.title,
  description: item.description,
  category: item.category,
  severity: item.severity,
  icon_kind: item.iconKind,
  icon_value: item.iconValue,
  color: item.color,
  bullet_style: item.bullet,
  text_size: item.textSize,
  position: item.position,
});

const stepsFromJson = (value: unknown): StrategyStep[] =>
  records(value).flatMap((s) =>
    text(s["id"]) === ""
      ? []
      : [
          {
            id: text(s["id"]),
            title: text(s["title"]),
            notes: text(s["notes"]),
            images: strings(s["images"]),
          },
        ],
  );

export const strategyFromRow = (row: PlaybookStrategyRow): PlaybookStrategy => ({
  id: row.id,
  title: row.title,
  summary: row.summary,
  images: strings(row.images),
  exampleNotes: row.example_notes,
  steps: stepsFromJson(row.steps),
  position: row.position,
});

export const strategyToRow = (strategy: PlaybookStrategy): PlaybookStrategyRow => ({
  id: strategy.id,
  title: strategy.title,
  summary: strategy.summary,
  images: strategy.images,
  example_notes: strategy.exampleNotes,
  steps: strategy.steps,
  position: strategy.position,
});

const quotesFromJson = (value: unknown): CreedQuote[] =>
  records(value).flatMap((q) =>
    text(q["id"]) === "" || text(q["text"]) === ""
      ? []
      : [{ id: text(q["id"]), text: text(q["text"]), tag: text(q["tag"]) }],
  );

const protocolFromJson = (value: unknown): ProtocolItem[] =>
  records(value).flatMap((i) =>
    text(i["id"]) === "" ? [] : [{ id: text(i["id"]), label: text(i["label"]) }],
  );

export const DEFAULT_SETTINGS: PlaybookSettings = {
  pillarsPerRow: 2,
  quotes: [],
  protocolItems: [],
  protocolDay: null,
  protocolDone: [],
};

export const settingsFromRow = (row: PlaybookSettingsRow | null): PlaybookSettings =>
  row === null
    ? DEFAULT_SETTINGS
    : {
        pillarsPerRow: (PILLARS_PER_ROW as readonly number[]).includes(row.pillars_per_row)
          ? (row.pillars_per_row as PillarsPerRow)
          : DEFAULT_SETTINGS.pillarsPerRow,
        quotes: quotesFromJson(row.quotes),
        protocolItems: protocolFromJson(row.protocol_items),
        protocolDay: row.protocol_day,
        protocolDone: strings(row.protocol_done),
      };

/** Only what changed is written, so saving one setting never overwrites another. */
export function settingsToRow(change: Partial<PlaybookSettings>): Partial<PlaybookSettingsRow> {
  const row: Partial<PlaybookSettingsRow> = {};
  if (change.pillarsPerRow !== undefined) row.pillars_per_row = change.pillarsPerRow;
  if (change.quotes !== undefined) row.quotes = change.quotes;
  if (change.protocolItems !== undefined) row.protocol_items = change.protocolItems;
  if (change.protocolDay !== undefined) row.protocol_day = change.protocolDay;
  if (change.protocolDone !== undefined) row.protocol_done = change.protocolDone;
  return row;
}
