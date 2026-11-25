import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";

const BOX =
  "surface-inset grid w-full place-content-center justify-items-center gap-1 border-dashed p-8 text-center transition-colors hover:bg-muted/50";

function Tile() {
  return (
    <span className="grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground">
      <Plus className="size-5" />
    </span>
  );
}

/** Dashed CTA shown while there are no trades to list. */
export function TradesEmptyState({
  hasAccounts,
  scoped,
  onLogTrade,
}: {
  hasAccounts: boolean;
  /** True when only some of the accounts are selected in the top bar. */
  scoped: boolean;
  onLogTrade: () => void;
}) {
  if (!hasAccounts) {
    return (
      <Link to="/" className={BOX}>
        <Tile />
        <span className="text-sm font-medium">Add an account first</span>
        <span className="text-xs text-muted-foreground">
          Every trade belongs to an account. Add one on the Dashboard.
        </span>
      </Link>
    );
  }
  return (
    <button type="button" onClick={onLogTrade} className={BOX}>
      <Tile />
      <span className="text-sm font-medium">Log your first trade</span>
      <span className="text-xs text-muted-foreground">
        {scoped ? "No trades on the selected accounts yet" : "Everything you log shows up here"}
      </span>
    </button>
  );
}
