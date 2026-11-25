import { useState } from "react";
import { DeleteAction, RowActions } from "@/components/common/row-actions";
import { Input } from "@/components/ui/input";
import type { PlaybookItem } from "@/types/playbook";

/**
 * A divider inside a pillar: a line with a label in the middle that is edited right there. The
 * label is saved when the field loses focus or Enter is pressed, not on every key.
 */
export function DividerRow({
  item,
  onRename,
  onRemove,
}: {
  item: PlaybookItem;
  onRename: (label: string) => void;
  onRemove: () => void;
}) {
  const [label, setLabel] = useState(item.title);
  const commit = () => {
    const next = label.trim();
    setLabel(next);
    if (next !== item.title) onRename(next);
  };
  return (
    <div className="group/actions flex items-center gap-2 py-1">
      <span className="h-px flex-1 bg-border" />
      <Input
        name={`divider-${item.id}`}
        aria-label="Section label"
        value={label}
        placeholder="Section label"
        onChange={(e) => setLabel(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        className="h-7 w-40 border-transparent bg-transparent px-1 text-center text-[10px] font-semibold tracking-widest text-muted-foreground uppercase shadow-none focus-visible:border-input"
      />
      <span className="h-px flex-1 bg-border" />
      <RowActions>
        <DeleteAction
          label={`Delete divider ${item.title || "section"}`}
          title="Delete"
          onClick={onRemove}
        />
      </RowActions>
    </div>
  );
}
