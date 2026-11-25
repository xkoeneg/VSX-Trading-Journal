import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { TagChip } from "@/components/common/tag-chip";
import { Input } from "@/components/ui/input";
import { categoryColor } from "@/lib/wiki";
import { cn } from "@/lib/utils";
import type { WikiEntry } from "@/types/wiki";

/** Pick the concepts this one links to: every other concept is a chip you toggle (with a search for long libraries). */
export function WikiRelatedPicker({
  entries,
  selfId,
  value,
  onChange,
}: {
  entries: readonly WikiEntry[];
  selfId: string;
  value: string[];
  onChange: (ids: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const options = useMemo(
    () =>
      entries
        .filter((e) => e.id !== selfId)
        .filter((e) => e.title.toLowerCase().includes(query.trim().toLowerCase()))
        .sort((a, b) => a.title.localeCompare(b.title)),
    [entries, selfId, query],
  );
  const toggle = (id: string) =>
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);

  if (entries.filter((e) => e.id !== selfId).length === 0) {
    return (
      <p className="text-xs text-muted-foreground">Add more concepts first, then link them here.</p>
    );
  }
  return (
    <div className="grid grid-cols-1 gap-2">
      <div className="relative">
        <Search
          aria-hidden
          className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          name="related-search"
          aria-label="Search concepts to link"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search concepts"
          className="pl-9"
        />
      </div>
      <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
        {options.map((e) => {
          const on = value.includes(e.id);
          return (
            <button
              key={e.id}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(e.id)}
              className={cn("rounded-md transition-opacity", !on && "opacity-50 hover:opacity-100")}
            >
              <TagChip
                label={e.title}
                color={on ? categoryColor(e.category) : "none"}
                className={cn(on && "ring-1 ring-primary/50")}
              />
            </button>
          );
        })}
        {options.length === 0 && (
          <p className="text-xs text-muted-foreground">No concept matches.</p>
        )}
      </div>
    </div>
  );
}
