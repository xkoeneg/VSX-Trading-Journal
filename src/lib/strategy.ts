import type { StrategyInput, StrategyStep } from "@/types/playbook";

/** `list` with the entry `fromId` moved to the place of `toId` (what a drag and drop does). */
export function moveBefore<T>(
  list: readonly T[],
  key: (item: T) => string,
  fromId: string,
  toId: string,
): T[] {
  const from = list.findIndex((item) => key(item) === fromId);
  const to = list.findIndex((item) => key(item) === toId);
  const next = [...list];
  if (from < 0 || to < 0 || from === to) return next;
  const [moved] = next.splice(from, 1);
  if (moved !== undefined) next.splice(to, 0, moved);
  return next;
}

/** `list` with the entry at `index` moved one place (-1 earlier, 1 later); unchanged at the ends. */
export function shiftAt<T>(list: readonly T[], index: number, delta: -1 | 1): T[] {
  const next = [...list];
  const target = index + delta;
  const moved = next[index];
  if (moved === undefined || target < 0 || target >= next.length) return next;
  next.splice(index, 1);
  next.splice(target, 0, moved);
  return next;
}

export const newStep = (): StrategyStep => ({
  id: crypto.randomUUID(),
  title: "",
  notes: "",
  images: [],
});

export const newStrategyDraft = (): StrategyInput => ({
  id: crypto.randomUUID(),
  title: "",
  summary: null,
  images: [],
  exampleNotes: null,
  steps: [],
});

/** A strategy needs a title; everything else is optional. */
export const isStrategyReady = (strategy: StrategyInput) => strategy.title.trim() !== "";

/** Trims the text and turns a blank summary or examples note into nothing, before saving. */
export const cleanStrategy = (strategy: StrategyInput): StrategyInput => {
  const summary = (strategy.summary ?? "").trim();
  const exampleNotes = (strategy.exampleNotes ?? "").trim();
  return {
    ...strategy,
    title: strategy.title.trim(),
    summary: summary === "" ? null : summary,
    exampleNotes: exampleNotes === "" ? null : exampleNotes,
    steps: strategy.steps.map((step) => ({
      ...step,
      title: step.title.trim(),
      notes: step.notes.trim(),
    })),
  };
};

/** Every picture a strategy uses (its examples and its steps'), to know which files to delete. */
export const strategyImages = (strategy: Pick<StrategyInput, "images" | "steps">) => [
  ...strategy.images,
  ...strategy.steps.flatMap((step) => step.images),
];
