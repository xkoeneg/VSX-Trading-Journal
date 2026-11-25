import { type LucideIcon } from "lucide-react";
import { DeleteAction, EditAction, RowActions } from "@/components/common/row-actions";
import { AccentTile } from "@/components/common/accent-tile";
import { JOURNAL_COLOR_STYLES } from "@/lib/journal-colors";
import { SEVERITY_COLOR, SEVERITY_LABEL } from "@/lib/playbook";
import { cn } from "@/lib/utils";
import type { PlaybookItem, RuleTextSize } from "@/types/playbook";

const TEXT: Record<RuleTextSize, { title: string; body: string }> = {
  small: { title: "text-xs", body: "text-[11px]" },
  normal: { title: "text-sm", body: "text-xs" },
  large: { title: "text-base", body: "text-sm" },
};

/** The marker in front of a rule: a coloured dot, its number, or its icon / emoji. */
function Marker({
  item,
  number,
  pillarIcon,
}: {
  item: PlaybookItem;
  number: number;
  pillarIcon: LucideIcon;
}) {
  if (item.bullet === "bullet") {
    return (
      <span className="grid size-6 shrink-0 place-items-center">
        <span className={cn("size-2 rounded-full", JOURNAL_COLOR_STYLES[item.color].dot)} />
      </span>
    );
  }
  if (item.bullet === "number") {
    return (
      <span
        className={cn(
          "num grid size-6 shrink-0 place-items-center rounded-md border text-xs font-medium",
          JOURNAL_COLOR_STYLES[item.color].chip,
        )}
      >
        {number}
      </span>
    );
  }
  return (
    <AccentTile
      size="sm"
      color={item.color}
      kind={item.iconKind}
      value={item.iconValue}
      fallback={pillarIcon}
    />
  );
}

/**
 * One rule: its marker, the title with a severity chip (and the optional category), and the lesson
 * learned in small muted text. With `onEdit` / `onRemove` it gets the usual hover buttons (always
 * visible on touch screens); without them it is a plain preview, as in the rule form.
 */
export function RuleRow({
  item,
  number,
  pillarIcon,
  onEdit,
  onRemove,
  flat = false,
}: {
  item: PlaybookItem;
  number: number;
  pillarIcon: LucideIcon;
  onEdit?: (() => void) | undefined;
  onRemove?: (() => void) | undefined;
  /** No inset surface: for a preview that already sits in a box. */
  flat?: boolean;
}) {
  const size = TEXT[item.textSize];
  return (
    <div
      className={cn(
        "group/actions flex items-start gap-3 p-3",
        !flat && "surface-inset transition-colors hover:border-foreground/20",
      )}
    >
      <Marker item={item} number={number} pillarIcon={pillarIcon} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h4 className={cn("font-medium leading-snug break-words", size.title)}>
            {item.title || "Untitled rule"}
          </h4>
          <span
            className={cn(
              "rounded-full border px-1.5 text-[10px] font-medium",
              JOURNAL_COLOR_STYLES[SEVERITY_COLOR[item.severity]].chip,
            )}
          >
            {SEVERITY_LABEL[item.severity]}
          </span>
          {item.category !== null && (
            <span className="text-[10px] tracking-wide text-muted-foreground uppercase">
              {item.category}
            </span>
          )}
        </div>
        {item.description !== null && (
          <p className={cn("mt-0.5 leading-relaxed break-words text-muted-foreground", size.body)}>
            {item.description}
          </p>
        )}
      </div>
      {(onEdit || onRemove) && (
        <RowActions>
          {onEdit && <EditAction label={`Edit rule ${item.title}`} title="Edit" onClick={onEdit} />}
          {onRemove && (
            <DeleteAction label={`Delete rule ${item.title}`} title="Delete" onClick={onRemove} />
          )}
        </RowActions>
      )}
    </div>
  );
}
