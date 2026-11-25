import { useQuery } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { journalOptionsQuery } from "@/lib/supabase/query-options";
import { useUser } from "@/providers/auth-provider";
import type { JournalColor, JournalKind, JournalOption } from "@/types/trading";

const NONE: JournalOption[] = [];

/** Looks up the colour a setup, confluence or mistake was given ("none" when it has none or was removed). */
export function useJournalColors() {
  const { data: saved = NONE } = useQuery(journalOptionsQuery(useUser().id));
  const colors = useMemo(
    () => new Map(saved.map((o) => [`${o.kind}:${o.name}`, o.color])),
    [saved],
  );
  return useCallback(
    (kind: JournalKind, name: string): JournalColor => colors.get(`${kind}:${name}`) ?? "none",
    [colors],
  );
}
