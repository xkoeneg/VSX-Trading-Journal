import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { byPosition, nextPosition } from "@/lib/playbook";
import { strategyImages } from "@/lib/strategy";
import { removePlaybookImagesQuietly } from "@/lib/supabase/playbook-storage";
import {
  deletePlaybookStrategy,
  insertPlaybookStrategy,
  upsertPlaybookStrategies,
} from "@/lib/supabase/playbook-queries";
import {
  playbookStrategiesKey,
  playbookStrategiesQuery,
} from "@/lib/supabase/playbook-query-options";
import { useUser } from "@/providers/auth-provider";
import { useWriter } from "@/providers/use-writer";
import type { PlaybookStrategy, StrategyInput } from "@/types/playbook";

const NONE: PlaybookStrategy[] = [];

/**
 * The user's strategy models. Like the rest of the playbook every change shows at once and is saved
 * in the background. Pictures live in storage: when a strategy (or a picture in it) goes away, its
 * files are deleted too.
 */
export function usePlaybookStrategies() {
  const userId = useUser().id;
  const queryClient = useQueryClient();
  const write = useWriter();
  const result = useQuery(playbookStrategiesQuery(userId));
  const saved = result.data ?? NONE;
  const key = useMemo(() => playbookStrategiesKey(userId), [userId]);
  const strategies = useMemo(() => [...saved].sort(byPosition), [saved]);

  /** A new strategy goes last. */
  const add = useCallback(
    (input: StrategyInput) => {
      const strategy: PlaybookStrategy = { ...input, position: nextPosition(saved) };
      queryClient.setQueryData<PlaybookStrategy[]>(key, (prev) => [...(prev ?? NONE), strategy]);
      write(() => insertPlaybookStrategy(strategy), "Couldn't save the strategy", [key]);
    },
    [saved, queryClient, key, write],
  );

  /** Saves an edit, keeping its place. Files no longer used by the strategy are deleted. */
  const update = useCallback(
    (input: StrategyInput) => {
      const current = saved.find((s) => s.id === input.id);
      if (!current) return;
      const next: PlaybookStrategy = { ...input, position: current.position };
      const kept = new Set(strategyImages(next));
      const gone = strategyImages(current).filter((path) => !kept.has(path));
      queryClient.setQueryData<PlaybookStrategy[]>(key, (prev) =>
        (prev ?? NONE).map((s) => (s.id === next.id ? next : s)),
      );
      write(
        async () => {
          await upsertPlaybookStrategies([next]);
          await removePlaybookImagesQuietly(gone);
        },
        "Couldn't save the strategy",
        [key],
      );
    },
    [saved, queryClient, key, write],
  );

  const remove = useCallback(
    (id: string) => {
      const current = saved.find((s) => s.id === id);
      if (!current) return;
      queryClient.setQueryData<PlaybookStrategy[]>(key, (prev) =>
        (prev ?? NONE).filter((s) => s.id !== id),
      );
      write(
        async () => {
          await deletePlaybookStrategy(id);
          await removePlaybookImagesQuietly(strategyImages(current));
        },
        "Couldn't delete the strategy",
        [key],
      );
    },
    [saved, queryClient, key, write],
  );

  /** Saves a new order: `ids` lists the strategies first to last; only moved ones are saved. */
  const reorder = useCallback(
    (ids: string[]) => {
      const changed = ids.flatMap((id, position) => {
        const target = saved.find((s) => s.id === id);
        return target && target.position !== position ? [{ ...target, position }] : [];
      });
      if (changed.length === 0) return;
      const byId = new Map(changed.map((s) => [s.id, s]));
      queryClient.setQueryData<PlaybookStrategy[]>(key, (prev) =>
        (prev ?? NONE).map((s) => byId.get(s.id) ?? s),
      );
      write(() => upsertPlaybookStrategies(changed), "Couldn't save the order", [key]);
    },
    [saved, queryClient, key, write],
  );

  const retry = useCallback(() => void result.refetch(), [result]);

  return {
    loading: result.isPending,
    failed: result.isError,
    retry,
    strategies,
    add,
    update,
    remove,
    reorder,
  };
}
