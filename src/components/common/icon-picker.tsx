import { ChevronDown, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { SegmentedControl } from "@/components/common/segmented-control";
import { AccentTile } from "@/components/common/accent-tile";
import { ICON_NAMES, RULE_EMOJIS, iconByName } from "@/components/common/playbook-icons";
import { JOURNAL_COLOR_STYLES } from "@/lib/journal-colors";
import { cn } from "@/lib/utils";
import type { RuleIconKind } from "@/types/playbook";
import { JOURNAL_COLORS, type JournalColor } from "@/types/trading";

/** The journal's colours as round swatches; the picked one gets a ring. */
export function ColorSwatches({
  value,
  onChange,
}: {
  value: JournalColor;
  onChange: (color: JournalColor) => void;
}) {
  return (
    <div role="group" aria-label="Colour" className="flex flex-wrap gap-2.5">
      {JOURNAL_COLORS.map((color) => {
        const { label, dot } = JOURNAL_COLOR_STYLES[color];
        return (
          <button
            key={color}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={value === color}
            onClick={() => onChange(color)}
            className={cn(
              "size-7 rounded-full transition-transform",
              dot,
              value === color &&
                "scale-110 ring-2 ring-foreground/70 ring-offset-2 ring-offset-popover",
            )}
          />
        );
      })}
    </div>
  );
}

/** Every icon a pillar or rule can wear; the picked one takes the tint of `color`. */
export function IconGrid({
  value,
  color,
  onChange,
}: {
  value: string | null;
  color: JournalColor;
  onChange: (name: string) => void;
}) {
  return (
    <div role="group" aria-label="Icon" className="grid grid-cols-8 gap-1.5">
      {ICON_NAMES.map((name) => {
        const Icon = iconByName(name);
        return (
          <button
            key={name}
            type="button"
            title={name}
            aria-label={name}
            aria-pressed={value === name}
            onClick={() => onChange(name)}
            className={cn(
              "grid size-8 place-items-center rounded-md border transition-colors",
              value === name
                ? JOURNAL_COLOR_STYLES[color].chip
                : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon className="size-4" />
          </button>
        );
      })}
    </div>
  );
}

function EmojiGrid({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (emoji: string) => void;
}) {
  return (
    <div role="group" aria-label="Emoji" className="grid grid-cols-8 gap-1.5">
      {RULE_EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          aria-label={emoji}
          aria-pressed={value === emoji}
          onClick={() => onChange(emoji)}
          className={cn(
            "grid size-8 place-items-center rounded-md border text-base transition-colors",
            value === emoji
              ? "border-primary/50 bg-primary/15"
              : "border-transparent hover:bg-muted",
          )}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}

type Tab = "icons" | "emoji" | "color";

const TABS = [
  { value: "icons", label: "Icons" },
  { value: "emoji", label: "Emoji" },
  { value: "color", label: "Colour" },
] as const;

export interface LookPatch {
  iconKind?: RuleIconKind;
  iconValue?: string | null;
  color?: JournalColor;
}

/**
 * "Icon & colour" of a rule: a row that shows the current look and opens a panel with three tabs
 * (icons, emoji, colour). Nothing picked = the pillar's own icon (`fallback`).
 */
export function IconPicker({
  kind,
  value,
  color,
  fallback,
  onChange,
}: {
  kind: RuleIconKind;
  value: string | null;
  color: JournalColor;
  fallback: LucideIcon;
  onChange: (patch: LookPatch) => void;
}) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("icons");
  return (
    <div className="grid gap-2">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-3 rounded-lg border bg-background/40 px-3 py-2 text-left text-sm transition-colors hover:border-foreground/20"
      >
        <AccentTile color={color} kind={kind} value={value} fallback={fallback} />
        <span className="flex-1">Icon & colour</span>
        <ChevronDown
          className={cn("size-4 text-muted-foreground transition-transform", open && "rotate-180")}
        />
      </button>
      {open && (
        <div className="grid gap-3 rounded-lg border bg-background/40 p-3">
          <SegmentedControl options={TABS} value={tab} onChange={setTab} className="w-full" />
          {tab === "icons" && (
            <IconGrid
              value={kind === "icon" ? value : null}
              color={color}
              onChange={(name) => onChange({ iconKind: "icon", iconValue: name })}
            />
          )}
          {tab === "emoji" && (
            <EmojiGrid
              value={kind === "emoji" ? value : null}
              onChange={(emoji) => onChange({ iconKind: "emoji", iconValue: emoji })}
            />
          )}
          {tab === "color" && (
            <ColorSwatches value={color} onChange={(c) => onChange({ color: c })} />
          )}
          {value !== null && (
            <button
              type="button"
              onClick={() => onChange({ iconKind: "icon", iconValue: null })}
              className="justify-self-start text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Use the pillar's icon
            </button>
          )}
        </div>
      )}
    </div>
  );
}
