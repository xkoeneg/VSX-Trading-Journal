import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { DEFAULT_LIFE_STATE, lifeStats } from "@/lib/life";
import {
  cleanConfig,
  completeAll,
  correctItem,
  editChallenge,
  resetProgress,
  setDayText,
  startChallenge,
  toggleItem,
  undoRecheck,
  spendRecheck,
} from "@/lib/life-actions";
import { presetFromConfig } from "@/lib/life-presets";
import { lifeKey, lifeQuery } from "@/lib/supabase/life-query-options";
import { saveLife } from "@/lib/supabase/life-queries";
import { dateToDay } from "@/lib/trades";
import { useUser } from "@/providers/auth-provider";
import { useWriter } from "@/providers/use-writer";
import type { ChallengeConfig, LifeState } from "@/types/life";

/**
 * The Life Discipline Hub's challenge: its setup, its days and the user's presets. Every action
 * decides from the state as it is NOW, updates the screen first and saves only what changed, so two
 * quick ticks never undo each other. A failed read just means "no challenge yet".
 */
export function useLife() {
  const userId = useUser().id;
  const queryClient = useQueryClient();
  const write = useWriter();
  const { data: state = DEFAULT_LIFE_STATE, isPending } = useQuery(lifeQuery(userId));
  const key = useMemo(() => lifeKey(userId), [userId]);
  const today = dateToDay(new Date());
  const stats = useMemo(() => lifeStats(state, today), [state, today]);

  /** Applies `decide` to the current state; the fields that differ are saved. */
  const change = useCallback(
    (decide: (current: LifeState) => LifeState | null) => {
      const current = queryClient.getQueryData<LifeState>(key) ?? DEFAULT_LIFE_STATE;
      const next = decide(current);
      if (next === null || next === current) return false;
      queryClient.setQueryData<LifeState>(key, next);
      const patch: Partial<LifeState> = {};
      if (next.config !== current.config) patch.config = next.config;
      if (next.startDate !== current.startDate) patch.startDate = next.startDate;
      if (next.logs !== current.logs) patch.logs = next.logs;
      if (next.presets !== current.presets) patch.presets = next.presets;
      write(() => saveLife(patch), "Couldn't save the change", [key]);
      return true;
    },
    [queryClient, key, write],
  );

  return {
    state,
    /** False until the challenge has been read from the database. */
    ready: !isPending,
    stats,
    today,
    toggle: (day: string, id: string) => change((s) => toggleItem(s, day, id)),
    completeAll: (day: string) => change((s) => completeAll(s, day)),
    /** Fixes a tick on a failed day; true when the last missing item was refused. */
    correct: (day: string, id: string) => {
      let blocked = false;
      change((s) => {
        const result = correctItem(s, day, id);
        blocked = result.blocked;
        return result.state;
      });
      return blocked;
    },
    recheck: (day: string, note: string) => change((s) => spendRecheck(s, day, today, note)),
    undoRecheck: (day: string) => change((s) => undoRecheck(s, day)),
    setText: (day: string, field: "reason" | "note", text: string) =>
      change((s) => setDayText(s, day, field, text)),
    start: (config: ChallengeConfig) => change((s) => startChallenge(s, config, today)),
    edit: (config: ChallengeConfig) => change((s) => editChallenge(s, config)),
    reset: () => change((s) => resetProgress(s, today)),
    savePreset: (name: string, config: ChallengeConfig) =>
      change((s) => ({
        ...s,
        presets: [...s.presets, presetFromConfig(name, cleanConfig(config))],
      })),
    overwritePreset: (id: string, config: ChallengeConfig) =>
      change((s) => ({
        ...s,
        presets: s.presets.map((p) => (p.id === id ? { ...p, config: cleanConfig(config) } : p)),
      })),
    deletePreset: (id: string) =>
      change((s) => ({ ...s, presets: s.presets.filter((p) => p.id !== id) })),
  };
}

/** What `useLife()` returns, for components that are handed it. */
export type Life = ReturnType<typeof useLife>;
