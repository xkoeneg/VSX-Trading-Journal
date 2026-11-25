import { vi } from "vitest";
import { DEFAULT_LIFE_STATE } from "@/lib/life";
import type { LifeState } from "@/types/life";

/** A tiny in-memory stand-in for the `life_discipline` row, so tests run without a network. */
export const lifeDb: { state: LifeState } = { state: DEFAULT_LIFE_STATE };

/** Replacement for `@/lib/supabase/life-queries`: use inside `vi.mock`. */
export const lifeQueriesMock = {
  fetchLife: vi.fn(() => Promise.resolve(lifeDb.state)),
  saveLife: vi.fn((change: Partial<LifeState>) => {
    lifeDb.state = { ...lifeDb.state, ...change };
    return Promise.resolve();
  }),
};
