import { useCallback } from "react";
import { usePlaybookSettings } from "@/providers/use-playbook-settings";

/** The user's own Daily Creed quotes (the starter quotes live in code, see `lib/creed.ts`). */
export function useCreed() {
  const { settings, change } = usePlaybookSettings();

  /** Returns the new quote's id, so the card can show it right away. */
  const add = useCallback(
    (text: string, tag: string) => {
      const id = crypto.randomUUID();
      change((s) => ({ quotes: [...s.quotes, { id, text: text.trim(), tag: tag.trim() }] }));
      return id;
    },
    [change],
  );

  const update = useCallback(
    (id: string, text: string, tag: string) =>
      change((s) => ({
        quotes: s.quotes.map((q) =>
          q.id === id ? { ...q, text: text.trim(), tag: tag.trim() } : q,
        ),
      })),
    [change],
  );

  const remove = useCallback(
    (id: string) => change((s) => ({ quotes: s.quotes.filter((q) => q.id !== id) })),
    [change],
  );

  return { own: settings.quotes, add, update, remove };
}
