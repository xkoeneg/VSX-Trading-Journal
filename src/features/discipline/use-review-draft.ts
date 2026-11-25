import { useState } from "react";
import { toast } from "sonner";
import { reviewedTrade } from "@/lib/discipline";
import { useTrades } from "@/providers/trades-provider";
import type { RulesStatus, Trade } from "@/types/trading";

/**
 * The review being written: its four answers, whether it can be saved, and `save`. It is a hook
 * (not part of the form) so the dialog can put the Cancel / Save footer under both panes while the
 * fields stay in the right one. Saving marks the trade reviewed, then calls `onSaved`.
 */
export function useReviewDraft(trade: Trade, onSaved: () => void) {
  const { updateTrade } = useTrades();
  const [rules, setRules] = useState<RulesStatus | null>(trade.rules);
  const [emotions, setEmotions] = useState(trade.emotions);
  const [mistakes, setMistakes] = useState(trade.mistakes);
  const [summary, setSummary] = useState(trade.lessons ?? "");
  // The review is done once an emotion is picked; mistakes are optional.
  const ready = rules !== null && emotions.length > 0;

  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (rules === null || emotions.length === 0) return;
    updateTrade(trade.id, reviewedTrade(trade, { rules, emotions, mistakes, summary }));
    toast.success(`${trade.symbol} review saved`);
    onSaved();
  }

  return {
    rules,
    setRules,
    emotions,
    setEmotions,
    mistakes,
    setMistakes,
    summary,
    setSummary,
    ready,
    save,
  };
}

export type ReviewDraft = ReturnType<typeof useReviewDraft>;
