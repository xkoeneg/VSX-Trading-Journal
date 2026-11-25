import { Layers, type LucideIcon } from "lucide-react";
import { iconByName } from "@/features/playbook/playbook-icons";
import { JOURNAL_COLOR_STYLES } from "@/lib/journal-colors";
import { cn } from "@/lib/utils";
import type { RuleIconKind } from "@/types/playbook";
import type { JournalColor } from "@/types/trading";

const SIZE = {
  sm: "size-6 rounded-md",
  md: "size-8 rounded-lg",
  lg: "size-10 rounded-xl",
} as const;
const ICON = { sm: "size-3.5", md: "size-4", lg: "size-5" } as const;
const EMOJI = { sm: "text-[13px]", md: "text-base", lg: "text-xl" } as const;

/**
 * A small tinted tile holding an icon or an emoji: the marker of a rule and the badge of a pillar.
 * The tint is the same chip style the journal's colours use. With no `value` it shows `fallback`.
 */
export function AccentTile({
  color,
  kind = "icon",
  value,
  fallback = Layers,
  size = "md",
  className,
}: {
  color: JournalColor;
  kind?: RuleIconKind;
  value: string | null;
  fallback?: LucideIcon;
  size?: keyof typeof SIZE;
  className?: string | undefined;
}) {
  const Icon = iconByName(value, fallback);
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center border",
        SIZE[size],
        JOURNAL_COLOR_STYLES[color].chip,
        className,
      )}
    >
      {kind === "emoji" && value !== null ? (
        <span className={cn("leading-none", EMOJI[size])}>{value}</span>
      ) : (
        <Icon className={ICON[size]} />
      )}
    </span>
  );
}
