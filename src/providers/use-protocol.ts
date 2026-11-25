import { useCallback } from "react";
import { doneToday, STARTER_PROTOCOL } from "@/lib/protocol";
import { dateToDay } from "@/lib/trades";
import { usePlaybookSettings } from "@/providers/use-playbook-settings";

/**
 * The pre-session protocol: the user's checklist and what is ticked today. The ticks belong to a
 * day, so tomorrow starts clean by itself; "reset" clears today's ticks early.
 */
export function useProtocol() {
  const { settings, change } = usePlaybookSettings();
  const today = dateToDay(new Date());
  const items = settings.protocolItems;
  const done = doneToday(settings, today);

  const toggle = useCallback(
    (id: string) =>
      change((s) => {
        const current = doneToday(s, today);
        return {
          protocolDay: today,
          protocolDone: current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
        };
      }),
    [change, today],
  );

  const reset = useCallback(
    () => change(() => ({ protocolDay: today, protocolDone: [] })),
    [change, today],
  );

  const addItem = useCallback(
    (label: string) =>
      change((s) => ({
        protocolItems: [...s.protocolItems, { id: crypto.randomUUID(), label: label.trim() }],
      })),
    [change],
  );

  const addStarterItems = useCallback(
    () =>
      change((s) => ({
        protocolItems: [
          ...s.protocolItems,
          ...STARTER_PROTOCOL.map((label) => ({ id: crypto.randomUUID(), label })),
        ],
      })),
    [change],
  );

  const renameItem = useCallback(
    (id: string, label: string) =>
      change((s) => ({
        protocolItems: s.protocolItems.map((i) =>
          i.id === id ? { ...i, label: label.trim() } : i,
        ),
      })),
    [change],
  );

  const removeItem = useCallback(
    (id: string) =>
      change((s) => ({
        protocolItems: s.protocolItems.filter((i) => i.id !== id),
        protocolDone: s.protocolDone.filter((x) => x !== id),
      })),
    [change],
  );

  return { items, done, toggle, reset, addItem, addStarterItems, renameItem, removeItem };
}
