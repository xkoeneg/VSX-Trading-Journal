import { CheckSquare, Download, Trash2 } from "lucide-react";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Button } from "@/components/ui/button";

export const VIEW_OPTIONS = [
  { value: "cards", label: "Cards" },
  { value: "table", label: "Table" },
] as const;
export type TradesView = (typeof VIEW_OPTIONS)[number]["value"];

/** Header actions of Trade History: view toggle + Select, or the bulk bar while selecting. */
export function TradesActions({
  view,
  onViewChange,
  exportCount,
  onExport,
  selecting,
  selectedCount,
  total,
  onStartSelect,
  onStopSelect,
  onSelectAll,
  onClearSelection,
  onDelete,
}: {
  view: TradesView;
  onViewChange: (view: TradesView) => void;
  /** Trades the filters currently show (what Export would write). */
  exportCount: number;
  onExport: () => void;
  selecting: boolean;
  selectedCount: number;
  /** Trades the filters currently show (what "Select all" would select). */
  total: number;
  onStartSelect: () => void;
  onStopSelect: () => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onDelete: () => void;
}) {
  if (!selecting) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl options={VIEW_OPTIONS} value={view} onChange={onViewChange} />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="bg-card"
          disabled={exportCount === 0}
          aria-label={`Export ${exportCount} ${exportCount === 1 ? "trade" : "trades"} as CSV`}
          onClick={onExport}
        >
          <Download className="size-4" /> <span className="hidden sm:inline">Export</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="bg-card"
          onClick={onStartSelect}
        >
          <CheckSquare className="size-4" /> Select
        </Button>
      </div>
    );
  }

  const all = selectedCount === total;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="num text-sm text-muted-foreground">{selectedCount} selected</span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="bg-card"
        onClick={all ? onClearSelection : onSelectAll}
      >
        {all ? "Deselect all" : `Select all ${total}`}
      </Button>
      <Button
        type="button"
        variant="destructive"
        size="sm"
        disabled={selectedCount === 0}
        onClick={onDelete}
      >
        <Trash2 className="size-4" /> Delete
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={onStopSelect}>
        Cancel
      </Button>
    </div>
  );
}
