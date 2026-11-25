import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Shown when trades exist but the search/filters hide all of them. */
export function TradesNoMatches({ onClear }: { onClear: () => void }) {
  return (
    <div className="surface-inset grid place-content-center justify-items-center gap-1 p-8 text-center">
      <span className="grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground">
        <SearchX className="size-5" />
      </span>
      <p className="text-sm font-medium">No trades match</p>
      <p className="text-xs text-muted-foreground">Try a different search or loosen the filters.</p>
      <Button type="button" variant="outline" size="sm" className="mt-3 bg-card" onClick={onClear}>
        Clear filters
      </Button>
    </div>
  );
}
