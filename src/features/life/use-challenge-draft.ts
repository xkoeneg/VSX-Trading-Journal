import { useState } from "react";
import type { LookPatch } from "@/components/common/icon-picker";
import { JOURNAL_COLORS } from "@/types/trading";
import type { ChallengeConfig, RoutineCategory, Weekday } from "@/types/life";

const COLORS = JOURNAL_COLORS.filter((c) => c !== "none");

/**
 * The setup being edited in the dialog: a copy of the challenge's setup with every change the
 * dialog can make (title, categories and their look, items, weekly items and their days). Nothing
 * is saved until the dialog's own button is pressed.
 */
export function useChallengeDraft(initial: ChallengeConfig, today: string) {
  const [draft, setDraft] = useState(initial);
  const patch = (change: Partial<ChallengeConfig>) => setDraft((d) => ({ ...d, ...change }));
  const category = (id: string, change: (c: RoutineCategory) => RoutineCategory) =>
    setDraft((d) => ({ ...d, categories: d.categories.map((c) => (c.id === id ? change(c) : c)) }));
  const item = (text: string) => ({ id: crypto.randomUUID(), text: text.trim(), since: today });

  return {
    draft,
    replace: setDraft,
    patch,
    addCategory: () =>
      setDraft((d) => ({
        ...d,
        categories: [
          ...d.categories,
          {
            id: crypto.randomUUID(),
            label: "",
            color: COLORS[d.categories.length % COLORS.length] ?? "blue",
            iconKind: "icon",
            iconValue: "ListChecks",
            items: [],
          },
        ],
      })),
    renameCategory: (id: string, label: string) => category(id, (c) => ({ ...c, label })),
    setLook: (id: string, look: LookPatch) => category(id, (c) => ({ ...c, ...look })),
    removeCategory: (id: string) =>
      setDraft((d) => ({ ...d, categories: d.categories.filter((c) => c.id !== id) })),
    addItem: (categoryId: string, text: string) =>
      text.trim() !== "" &&
      category(categoryId, (c) => ({ ...c, items: [...c.items, item(text)] })),
    renameItem: (categoryId: string, id: string, text: string) =>
      category(categoryId, (c) => ({
        ...c,
        items: c.items.map((i) => (i.id === id ? { ...i, text } : i)),
      })),
    removeItem: (categoryId: string, id: string) =>
      category(categoryId, (c) => ({ ...c, items: c.items.filter((i) => i.id !== id) })),
    addWeekly: (text: string) =>
      text.trim() !== "" &&
      setDraft((d) => ({ ...d, weekly: [...d.weekly, { ...item(text), days: [] }] })),
    renameWeekly: (id: string, text: string) =>
      setDraft((d) => ({ ...d, weekly: d.weekly.map((i) => (i.id === id ? { ...i, text } : i)) })),
    removeWeekly: (id: string) =>
      setDraft((d) => ({ ...d, weekly: d.weekly.filter((i) => i.id !== id) })),
    toggleDay: (id: string, day: Weekday) =>
      setDraft((d) => ({
        ...d,
        weekly: d.weekly.map((i) =>
          i.id !== id
            ? i
            : {
                ...i,
                days: i.days.includes(day) ? i.days.filter((x) => x !== day) : [...i.days, day],
              },
        ),
      })),
  };
}

export type ChallengeDraft = ReturnType<typeof useChallengeDraft>;
