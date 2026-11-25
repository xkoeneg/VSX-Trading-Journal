import { FormField } from "@/components/common/form-field";
import { FormSection } from "@/components/common/form-section";
import { Textarea } from "@/components/ui/textarea";
import type { TradeFormState } from "@/features/trades/use-trade-form-state";

/** Tab 4: what went wrong, what was learned, and free notes. */
export function TradeReflectionTab({ state }: { state: TradeFormState }) {
  const { values: v, set } = state;
  return (
    <div className="grid gap-4">
      <FormSection title="Mistakes & lessons">
        <FormField label="Mistakes analysis" htmlFor="trade-analysis">
          <Textarea
            id="trade-analysis"
            name="mistakesAnalysis"
            rows={4}
            placeholder="What went wrong?"
            value={v.mistakesAnalysis}
            onChange={(e) => set("mistakesAnalysis", e.target.value)}
          />
        </FormField>
        <FormField label="Lessons learned" htmlFor="trade-lessons">
          <Textarea
            id="trade-lessons"
            name="lessons"
            rows={4}
            placeholder="What did you learn?"
            value={v.lessons}
            onChange={(e) => set("lessons", e.target.value)}
          />
        </FormField>
      </FormSection>
      <FormSection title="Notes">
        <FormField label="Notes" htmlFor="trade-notes">
          <Textarea
            id="trade-notes"
            name="notes"
            rows={3}
            placeholder="What went well? What would you change?"
            value={v.notes}
            onChange={(e) => set("notes", e.target.value)}
          />
        </FormField>
      </FormSection>
    </div>
  );
}
