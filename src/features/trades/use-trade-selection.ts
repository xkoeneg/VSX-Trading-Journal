import { useCallback, useMemo, useState } from "react";
import type { Trade } from "@/types/trading";

/**
 * Select mode of Trade History. `shown` = the trades the filters currently show: only those can
 * count as selected, so a trade hidden by a filter is never deleted by accident.
 */
export function useTradeSelection(shown: Trade[]) {
  const [selecting, setSelecting] = useState(false);
  const [ids, setIds] = useState<ReadonlySet<string>>(new Set());

  const selected = useMemo(() => shown.filter((t) => ids.has(t.id)), [shown, ids]);
  const selectedIds = useMemo<ReadonlySet<string>>(
    () => new Set(selected.map((t) => t.id)),
    [selected],
  );

  const start = useCallback(() => setSelecting(true), []);
  const clear = useCallback(() => setIds(new Set()), []);
  const stop = useCallback(() => {
    setSelecting(false);
    setIds(new Set());
  }, []);
  const toggle = useCallback((id: string) => {
    setIds((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);
  const selectAll = useCallback(() => setIds(new Set(shown.map((t) => t.id))), [shown]);

  return { selecting, selected, selectedIds, start, stop, clear, toggle, selectAll };
}
