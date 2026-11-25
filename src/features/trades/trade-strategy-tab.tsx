import { JournalField } from "@/features/trades/journal-field";
import type { TradeFormState } from "@/features/trades/use-trade-form-state";

/**
 * Tab 2: setups, confluences and mistakes, each from the user's own list. In every list you can
 * type to add, drag the handle to reorder, tap the dot to colour, and delete (with a confirmation).
 * No explanatory captions: the controls speak for themselves.
 */
export function TradeStrategyTab({ state }: { state: TradeFormState }) {
  const { values: v, set } = state;
  return (
    <div className="grid gap-3">
      <JournalField
        kind="setup"
        name="setup"
        title="Setup types"
        placeholder="Select setup types…"
        values={v.setups}
        onChange={(next) => set("setups", next)}
      />
      <JournalField
        kind="confluence"
        name="confluence"
        title="Confluences"
        placeholder="Select confluences…"
        values={v.confluences}
        onChange={(next) => set("confluences", next)}
      />
      <JournalField
        kind="mistake"
        name="mistake"
        title="Mistakes made"
        placeholder="Select mistakes made…"
        values={v.mistakes}
        onChange={(next) => set("mistakes", next)}
      />
    </div>
  );
}
