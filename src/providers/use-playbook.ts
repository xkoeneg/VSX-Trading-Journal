import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { byPosition, groupItems, nextPosition, STARTER_PILLARS } from "@/lib/playbook";
import {
  deletePlaybookItem,
  deletePlaybookPillar,
  insertPlaybookItems,
  insertPlaybookPillars,
  upsertPlaybookItems,
  upsertPlaybookPillars,
} from "@/lib/supabase/playbook-queries";
import {
  playbookItemsKey,
  playbookItemsQuery,
  playbookPillarsKey,
  playbookPillarsQuery,
} from "@/lib/supabase/playbook-query-options";
import { useUser } from "@/providers/auth-provider";
import { usePlaybookSettings } from "@/providers/use-playbook-settings";
import { useWriter } from "@/providers/use-writer";
import type {
  ItemInput,
  PillarInput,
  PillarsPerRow,
  PlaybookItem,
  PlaybookPillar,
} from "@/types/playbook";

const NO_PILLARS: PlaybookPillar[] = [];
const NO_ITEMS: PlaybookItem[] = [];

/**
 * The Rules Playbook: pillars, and the rules and dividers filed under them. Every change shows at
 * once and is saved in the background (like the journal's pick-lists); a failed save is told to the
 * user and the lists are read again.
 */
export function usePlaybook() {
  const userId = useUser().id;
  const queryClient = useQueryClient();
  const write = useWriter();
  const pillarsResult = useQuery(playbookPillarsQuery(userId));
  const itemsResult = useQuery(playbookItemsQuery(userId));
  // A failed settings read only means "use the defaults": it never blocks the page.
  const { settings, change } = usePlaybookSettings();

  const savedPillars = pillarsResult.data ?? NO_PILLARS;
  const savedItems = itemsResult.data ?? NO_ITEMS;
  const pillarsKey = useMemo(() => playbookPillarsKey(userId), [userId]);
  const itemsKey = useMemo(() => playbookItemsKey(userId), [userId]);

  const pillars = useMemo(() => [...savedPillars].sort(byPosition), [savedPillars]);
  const groups = useMemo(() => groupItems(savedItems), [savedItems]);
  const itemsOf = useCallback((pillarId: string) => groups.get(pillarId) ?? NO_ITEMS, [groups]);

  const addPillars = useCallback(
    (inputs: readonly PillarInput[]) => {
      let position = nextPosition(savedPillars);
      const created: PlaybookPillar[] = inputs.map((input) => ({
        id: crypto.randomUUID(),
        name: input.name.trim(),
        color: input.color,
        icon: input.icon,
        position: position++,
      }));
      queryClient.setQueryData<PlaybookPillar[]>(pillarsKey, (prev) => [
        ...(prev ?? NO_PILLARS),
        ...created,
      ]);
      write(() => insertPlaybookPillars(created), "Couldn't save the pillar", [pillarsKey]);
    },
    [savedPillars, queryClient, pillarsKey, write],
  );

  const addPillar = useCallback((input: PillarInput) => addPillars([input]), [addPillars]);
  const addStarterPillars = useCallback(() => addPillars(STARTER_PILLARS), [addPillars]);

  const updatePillar = useCallback(
    (id: string, input: PillarInput) => {
      const current = savedPillars.find((p) => p.id === id);
      if (!current) return;
      const next: PlaybookPillar = { ...current, ...input, name: input.name.trim() };
      queryClient.setQueryData<PlaybookPillar[]>(pillarsKey, (prev) =>
        (prev ?? NO_PILLARS).map((p) => (p.id === id ? next : p)),
      );
      write(() => upsertPlaybookPillars([next]), "Couldn't save the pillar", [pillarsKey]);
    },
    [savedPillars, queryClient, pillarsKey, write],
  );

  /** Also removes the pillar's rules and dividers, here and in the database. */
  const removePillar = useCallback(
    (id: string) => {
      queryClient.setQueryData<PlaybookPillar[]>(pillarsKey, (prev) =>
        (prev ?? NO_PILLARS).filter((p) => p.id !== id),
      );
      queryClient.setQueryData<PlaybookItem[]>(itemsKey, (prev) =>
        (prev ?? NO_ITEMS).filter((i) => i.pillarId !== id),
      );
      write(() => deletePlaybookPillar(id), "Couldn't delete the pillar", [pillarsKey, itemsKey]);
    },
    [queryClient, pillarsKey, itemsKey, write],
  );

  /** A new rule or divider goes to the end of its pillar. */
  const addItem = useCallback(
    (input: ItemInput) => {
      const item: PlaybookItem = {
        ...input,
        id: crypto.randomUUID(),
        position: nextPosition(groups.get(input.pillarId) ?? NO_ITEMS),
      };
      queryClient.setQueryData<PlaybookItem[]>(itemsKey, (prev) => [...(prev ?? NO_ITEMS), item]);
      write(() => insertPlaybookItems([item]), "Couldn't save the rule", [itemsKey]);
    },
    [groups, queryClient, itemsKey, write],
  );

  /** Changes a rule or divider. Moved to another pillar, it goes to the end of that pillar. */
  const updateItem = useCallback(
    (id: string, patch: Partial<ItemInput>) => {
      const current = savedItems.find((i) => i.id === id);
      if (!current) return;
      const pillarId = patch.pillarId ?? current.pillarId;
      const position =
        pillarId === current.pillarId
          ? current.position
          : nextPosition(groups.get(pillarId) ?? NO_ITEMS);
      const next: PlaybookItem = { ...current, ...patch, id, pillarId, position };
      queryClient.setQueryData<PlaybookItem[]>(itemsKey, (prev) =>
        (prev ?? NO_ITEMS).map((i) => (i.id === id ? next : i)),
      );
      write(() => upsertPlaybookItems([next]), "Couldn't save the rule", [itemsKey]);
    },
    [savedItems, groups, queryClient, itemsKey, write],
  );

  const removeItem = useCallback(
    (id: string) => {
      queryClient.setQueryData<PlaybookItem[]>(itemsKey, (prev) =>
        (prev ?? NO_ITEMS).filter((i) => i.id !== id),
      );
      write(() => deletePlaybookItem(id), "Couldn't delete the rule", [itemsKey]);
    },
    [queryClient, itemsKey, write],
  );

  const setPillarsPerRow = useCallback(
    (pillarsPerRow: PillarsPerRow) => change(() => ({ pillarsPerRow })),
    [change],
  );

  const retry = useCallback(() => {
    void pillarsResult.refetch();
    void itemsResult.refetch();
  }, [pillarsResult, itemsResult]);

  return {
    loading: pillarsResult.isPending || itemsResult.isPending,
    failed: pillarsResult.isError || itemsResult.isError,
    retry,
    pillars,
    itemsOf,
    pillarsPerRow: settings.pillarsPerRow,
    addPillar,
    addStarterPillars,
    updatePillar,
    removePillar,
    addItem,
    updateItem,
    removeItem,
    setPillarsPerRow,
  };
}
