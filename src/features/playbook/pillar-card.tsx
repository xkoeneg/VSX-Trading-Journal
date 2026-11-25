import { Plus, SeparatorHorizontal } from "lucide-react";
import { DeleteAction, EditAction, RowActions } from "@/components/common/row-actions";
import { Button } from "@/components/ui/button";
import { AccentTile } from "@/components/common/accent-tile";
import { DividerRow } from "@/features/playbook/divider-row";
import { iconByName } from "@/components/common/playbook-icons";
import { RuleRow } from "@/features/playbook/rule-row";
import { JOURNAL_COLOR_STYLES } from "@/lib/journal-colors";
import { ruleCount, ruleNumbers } from "@/lib/playbook";
import { cn } from "@/lib/utils";
import type { PlaybookItem, PlaybookPillar } from "@/types/playbook";

/**
 * One pillar of the playbook: a card with a thin bar and badge in the pillar's colour, its rules and
 * dividers in order, and the buttons to add a rule or a divider (always there) and to edit or delete
 * the pillar (shown on hover on a mouse, always on touch screens).
 */
export function PillarCard({
  pillar,
  items,
  onAddRule,
  onAddDivider,
  onEdit,
  onRemove,
  onEditRule,
  onRemoveItem,
  onRenameDivider,
}: {
  pillar: PlaybookPillar;
  items: readonly PlaybookItem[];
  onAddRule: () => void;
  onAddDivider: () => void;
  onEdit: () => void;
  onRemove: () => void;
  onEditRule: (item: PlaybookItem) => void;
  onRemoveItem: (item: PlaybookItem) => void;
  onRenameDivider: (item: PlaybookItem, label: string) => void;
}) {
  const count = ruleCount(items);
  const numbers = ruleNumbers(items);
  const Icon = iconByName(pillar.icon);
  return (
    <section className="glass relative flex flex-col overflow-hidden p-5">
      <span
        aria-hidden
        className={cn("absolute inset-x-0 top-0 h-0.5", JOURNAL_COLOR_STYLES[pillar.color].dot)}
      />
      <header className="group/actions flex items-center gap-3">
        <AccentTile size="lg" color={pillar.color} value={pillar.icon} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-semibold tracking-tight">{pillar.name}</h2>
          <p className="num text-xs text-muted-foreground">
            {count} {count === 1 ? "rule" : "rules"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground pointer-coarse:size-9"
            aria-label={`Add rule to ${pillar.name}`}
            title="Add rule"
            onClick={onAddRule}
          >
            <Plus className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground pointer-coarse:size-9"
            aria-label={`Add divider to ${pillar.name}`}
            title="Add divider"
            onClick={onAddDivider}
          >
            <SeparatorHorizontal className="size-4" />
          </Button>
          <RowActions>
            <EditAction
              size="md"
              label={`Edit pillar ${pillar.name}`}
              title="Edit pillar"
              onClick={onEdit}
            />
            <DeleteAction
              size="md"
              label={`Delete pillar ${pillar.name}`}
              title="Delete pillar"
              onClick={onRemove}
            />
          </RowActions>
        </div>
      </header>
      <div className="mt-4 grid gap-2">
        {items.length === 0 && (
          <button
            type="button"
            onClick={onAddRule}
            className="surface-inset flex items-center justify-center gap-2 border-dashed p-4 text-sm text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
          >
            <Plus className="size-4" /> Add the first rule
          </button>
        )}
        {items.map((item) =>
          item.type === "divider" ? (
            <DividerRow
              key={item.id}
              item={item}
              onRename={(label) => onRenameDivider(item, label)}
              onRemove={() => onRemoveItem(item)}
            />
          ) : (
            <RuleRow
              key={item.id}
              item={item}
              number={numbers.get(item.id) ?? 0}
              pillarIcon={Icon}
              onEdit={() => onEditRule(item)}
              onRemove={() => onRemoveItem(item)}
            />
          ),
        )}
      </div>
    </section>
  );
}
