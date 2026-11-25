import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ImageStrip } from "@/features/playbook/image-strip";
import type { StrategyStep } from "@/types/playbook";

/** One entry step in the strategy form: its title, notes and pictures, with move and delete buttons. */
export function StepEditor({
  strategyId,
  index,
  count,
  step,
  onChange,
  onImages,
  onMove,
  onRemove,
  onUploaded,
}: {
  strategyId: string;
  index: number;
  count: number;
  step: StrategyStep;
  onChange: (patch: Partial<Pick<StrategyStep, "title" | "notes">>) => void;
  /** Changes the pictures as a function of the current list, so slow uploads never overwrite edits. */
  onImages: (update: (previous: string[]) => string[]) => void;
  onMove: (delta: -1 | 1) => void;
  onRemove: () => void;
  onUploaded: (path: string) => void;
}) {
  return (
    <div className="grid gap-3 rounded-lg border bg-background/40 p-3">
      <div className="flex items-center gap-2">
        <span className="num grid size-6 shrink-0 place-items-center rounded-md border border-primary/30 bg-primary/10 text-xs font-medium text-primary">
          {index + 1}
        </span>
        <Input
          name={`step-title-${step.id}`}
          aria-label={`Step ${index + 1} title`}
          autoComplete="off"
          value={step.title}
          onChange={(e) => onChange({ title: e.target.value })}
          placeholder="e.g. Wait for the sweep of the high"
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 text-muted-foreground"
          aria-label={`Move step ${index + 1} up`}
          disabled={index === 0}
          onClick={() => onMove(-1)}
        >
          <ArrowUp className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 text-muted-foreground"
          aria-label={`Move step ${index + 1} down`}
          disabled={index === count - 1}
          onClick={() => onMove(1)}
        >
          <ArrowDown className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 text-muted-foreground hover:text-loss"
          aria-label={`Delete step ${index + 1}`}
          onClick={onRemove}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
      <Textarea
        name={`step-notes-${step.id}`}
        aria-label={`Step ${index + 1} notes`}
        rows={2}
        value={step.notes}
        onChange={(e) => onChange({ notes: e.target.value })}
        placeholder="What exactly has to be true before moving on?"
      />
      <ImageStrip
        strategyId={strategyId}
        label={`step ${index + 1} picture`}
        paths={step.images}
        onUploaded={onUploaded}
        onChange={onImages}
      />
    </div>
  );
}
