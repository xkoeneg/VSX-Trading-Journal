import { Check, X } from "lucide-react";
import { FormSection } from "@/components/common/form-section";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ReviewDraft } from "@/features/discipline/use-review-draft";
import { ReviewPick } from "@/features/discipline/review-pick";
import { cn } from "@/lib/utils";

const CHOICES = [
  {
    value: "followed",
    label: "Rule followed",
    icon: Check,
    active: "border-profit/50 bg-profit/15 text-profit",
  },
  {
    value: "broken",
    label: "Rule broken",
    icon: X,
    active: "border-loss/50 bg-loss/15 text-loss",
  },
] as const;

/**
 * The three blocks of the review editor (the last one, the notes, grows to the bottom of the pane), with the pickers and the text box in place, bound to a
 * `useReviewDraft`. It has no form and no buttons of its own: the dialog wraps it (and the trade
 * pane) in one form and puts Cancel / Save under both panes.
 */
export function ReviewFields({ draft }: { draft: ReviewDraft }) {
  return (
    <div className="flex flex-1 flex-col gap-4">
      <FormSection title="Rule adherence">
        <div className="flex gap-2">
          {CHOICES.map(({ value, label, icon: Icon, active }) => (
            <button
              key={value}
              type="button"
              aria-pressed={draft.rules === value}
              onClick={() => draft.setRules(value)}
              className={cn(
                "flex items-center gap-1.5 rounded-lg border bg-background/40 px-3 py-1.5 text-sm transition-colors",
                draft.rules === value ? active : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-4" /> {label}
            </button>
          ))}
        </div>
      </FormSection>
      <FormSection title="Emotions & mistakes">
        <ReviewPick
          kind="emotion"
          name="emotion"
          label="Emotions tracker (required)"
          placeholder="Select emotions…"
          values={draft.emotions}
          onChange={draft.setEmotions}
        />
        <ReviewPick
          kind="mistake"
          name="mistake"
          label="Mistakes analysis"
          placeholder="Select mistakes…"
          values={draft.mistakes}
          onChange={draft.setMistakes}
        />
      </FormSection>
      <FormSection title="Performance evaluation" className="flex-1 grid-rows-[auto_1fr]">
        <div className="grid grid-rows-[auto_1fr] gap-2">
          <Label htmlFor="review-summary" className="text-xs text-muted-foreground">
            Performance evaluation summary
          </Label>
          <Textarea
            id="review-summary"
            className="h-full min-h-28 resize-none"
            value={draft.summary}
            onChange={(e) => draft.setSummary(e.target.value)}
            placeholder="What was going through your mind? Any psychological patterns or session observations worth remembering…"
          />
        </div>
      </FormSection>
    </div>
  );
}
