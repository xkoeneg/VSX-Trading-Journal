import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import {
  deleteJournalOption,
  insertJournalOption,
  updateJournalOptions,
} from "@/lib/supabase/queries";
import { journalOptionsKey, journalOptionsQuery } from "@/lib/supabase/query-options";
import { useUser } from "@/providers/auth-provider";
import { useWriter } from "@/providers/use-writer";
import type { JournalColor, JournalKind, JournalOption } from "@/types/trading";

const NONE: JournalOption[] = [];

/** A choice as the pick-list shows it: its name and colour. */
export interface TagOption {
  value: string;
  color: JournalColor;
}

const inOrder = (a: JournalOption, b: JournalOption) =>
  a.position - b.position || a.name.localeCompare(b.name, undefined, { sensitivity: "base" });

/**
 * The pick-list of one kind (setups, confluences or mistakes), in the order the user dragged it
 * into. Every change shows at once and is saved in the background; trades keep only the NAME, so
 * removing or recolouring a choice never edits a trade.
 */
export function useJournalOptions(kind: JournalKind) {
  const userId = useUser().id;
  const queryClient = useQueryClient();
  const write = useWriter();
  const { data: saved = NONE } = useQuery(journalOptionsQuery(userId));
  const key = useMemo(() => journalOptionsKey(userId), [userId]);

  const own = useMemo(() => saved.filter((o) => o.kind === kind).sort(inOrder), [saved, kind]);
  const options: TagOption[] = useMemo(
    () => own.map((o) => ({ value: o.name, color: o.color })),
    [own],
  );

  const patch = useCallback(
    (changed: JournalOption[]) => {
      const byId = new Map(changed.map((o) => [o.id, o]));
      queryClient.setQueryData<JournalOption[]>(key, (prev) =>
        (prev ?? NONE).map((o) => byId.get(o.id) ?? o),
      );
      write(() => updateJournalOptions(changed), "Couldn't save the change", [key]);
    },
    [queryClient, key, write],
  );

  const add = useCallback(
    (raw: string) => {
      const name = raw.trim();
      if (name === "" || own.some((o) => o.name === name)) return;
      const position = own.reduce((max, o) => Math.max(max, o.position + 1), 0);
      const option: JournalOption = {
        id: crypto.randomUUID(),
        kind,
        name,
        color: "none",
        position,
      };
      queryClient.setQueryData<JournalOption[]>(key, (prev) => [...(prev ?? NONE), option]);
      write(() => insertJournalOption(option), "Couldn't save the new choice", [key]);
    },
    [own, kind, queryClient, key, write],
  );

  const recolor = useCallback(
    (name: string, color: JournalColor) => {
      const target = own.find((o) => o.name === name);
      if (target && target.color !== color) patch([{ ...target, color }]);
    },
    [own, patch],
  );

  /** Saves a new order: `names` lists the choices top to bottom. */
  const reorder = useCallback(
    (names: string[]) => {
      const changed = names.flatMap((name, position) => {
        const target = own.find((o) => o.name === name);
        return target && target.position !== position ? [{ ...target, position }] : [];
      });
      if (changed.length > 0) patch(changed);
    },
    [own, patch],
  );

  const remove = useCallback(
    (name: string) => {
      const target = own.find((o) => o.name === name);
      if (!target) return;
      queryClient.setQueryData<JournalOption[]>(key, (prev) =>
        (prev ?? NONE).filter((o) => o.id !== target.id),
      );
      write(() => deleteJournalOption(target.id), "Couldn't delete the choice", [key]);
    },
    [own, queryClient, key, write],
  );

  return { options, add, recolor, reorder, remove };
}
