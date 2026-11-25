import {
  CornerDownLeft,
  Crosshair,
  FilePlus,
  Heart,
  Sunrise,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NOTEBOOK_TEMPLATES } from "@/lib/notebook";
import type { NotebookTemplate } from "@/types/notebook";

const TEMPLATE_ICONS: Record<string, LucideIcon> = {
  blank: FilePlus,
  "daily-reflection": Sunrise,
  gratitude: Heart,
  "trade-postmortem": Crosshair,
};

/**
 * The top of the library: a capture bar (type a thought, press Enter, it is saved as a note without
 * leaving the page) and one-tap template starters. It is what makes a note cost no clicks.
 */
export function QuickCapture({
  where,
  onCapture,
  onTemplate,
}: {
  /** Where a captured note goes, e.g. "All notes" or the open folder's name. */
  where: string;
  onCapture: (text: string) => void;
  onTemplate: (template: NotebookTemplate) => void;
}) {
  const [text, setText] = useState("");
  const submit = () => {
    const clean = text.trim();
    if (clean === "") return;
    onCapture(clean);
    setText("");
  };
  return (
    <section
      aria-label="Quick note"
      className="glass relative grid gap-4 overflow-hidden p-4 before:pointer-events-none before:absolute before:inset-0 before:bg-gradient-to-br before:from-primary/10 before:via-transparent before:to-transparent sm:p-5"
    >
      <div className="relative flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/30">
          <Zap className="size-5" />
        </span>
        <Input
          name="quick-note"
          aria-label="Quick note"
          autoComplete="off"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              submit();
            }
          }}
          placeholder="Capture a thought, a level, a lesson…"
          className="h-11 min-w-0 flex-1 border-transparent bg-background/60 text-base"
        />
        <Button
          type="button"
          onClick={submit}
          disabled={text.trim() === ""}
          className="h-11 shrink-0 gap-2 px-4"
        >
          Save
          <CornerDownLeft className="size-4 opacity-70" />
        </Button>
      </div>
      <div className="relative flex items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden">
        <span className="mr-1 shrink-0 text-xs text-muted-foreground">Start from</span>
        {NOTEBOOK_TEMPLATES.map((t) => {
          const Icon = TEMPLATE_ICONS[t.id] ?? FilePlus;
          return (
            <button
              key={t.id}
              type="button"
              title={t.description}
              onClick={() => onTemplate(t)}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-border bg-background/60 px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-foreground"
            >
              <Icon className="size-3.5" />
              {t.name}
            </button>
          );
        })}
        <span className="ml-auto hidden text-[11px] text-muted-foreground sm:inline">
          Saved to <span className="text-foreground/80">{where}</span>
        </span>
      </div>
    </section>
  );
}
