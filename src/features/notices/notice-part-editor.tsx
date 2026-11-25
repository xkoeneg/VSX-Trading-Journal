import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NoticeImageStrip } from "@/features/notices/notice-image-strip";
import type { NoticePart } from "@/types/notices";

/** One part of a notice in the form: its title, notes and pictures, with move and delete buttons (built like the playbook's `StepEditor`). */
export function NoticePartEditor({
  index,
  count,
  part,
  titlePlaceholder,
  onChange,
  onImages,
  onMove,
  onRemove,
  onUploaded,
}: {
  index: number;
  count: number;
  part: NoticePart;
  titlePlaceholder: string;
  onChange: (patch: Partial<Pick<NoticePart, "title" | "notes">>) => void;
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
          name={`part-title-${part.id}`}
          aria-label={`Part ${index + 1} title`}
          autoComplete="off"
          value={part.title}
          onChange={(e) => onChange({ title: e.target.value })}
          placeholder={titlePlaceholder}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 text-muted-foreground"
          aria-label={`Move part ${index + 1} up`}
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
          aria-label={`Move part ${index + 1} down`}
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
          aria-label={`Delete part ${index + 1}`}
          onClick={onRemove}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
      <Textarea
        name={`part-notes-${part.id}`}
        aria-label={`Part ${index + 1} notes`}
        rows={2}
        value={part.notes}
        onChange={(e) => onChange({ notes: e.target.value })}
        placeholder="Explain what is happening in this part."
      />
      <NoticeImageStrip
        label={`part ${index + 1} picture`}
        paths={part.images}
        onUploaded={onUploaded}
        onChange={onImages}
      />
    </div>
  );
}
