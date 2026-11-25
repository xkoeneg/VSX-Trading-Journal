import { ChevronLeft, ChevronRight, Plus, Target } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { SectionCard } from "@/components/common/section-card";
import { Button } from "@/components/ui/button";
import { PlaybookRemoveDialog, type RemoveTarget } from "@/features/playbook/remove-dialog";
import { StrategyCard } from "@/features/playbook/strategy-card";
import { StrategyDialog } from "@/features/playbook/strategy-dialog";
import { StrategyViewDialog } from "@/features/playbook/strategy-view-dialog";
import { useDragReorder } from "@/features/playbook/use-drag-reorder";
import { moveBefore } from "@/lib/strategy";
import { usePlaybookStrategies } from "@/providers/use-playbook-strategies";
import type { PlaybookStrategy, StrategyInput } from "@/types/playbook";

/**
 * "Strategy Models": a row of the user's strategies to scroll through (arrows), open (read view with
 * the pictures and steps), add, edit, delete (asks first) and put in order (drag a card). Pictures are private files; see `playbook-storage.ts`.
 */
export function StrategiesSection({ className }: { className?: string | undefined }) {
  const sm = usePlaybookStrategies();
  const scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });
  const [view, setView] = useState<{ open: boolean; id: string }>({ open: false, id: "" });
  const [edit, setEdit] = useState<{ open: boolean; strategy: PlaybookStrategy | null }>({
    open: false,
    strategy: null,
  });
  const [removing, setRemoving] = useState<RemoveTarget | null>(null);

  const ids = sm.strategies.map((s) => s.id);
  const drag = useDragReorder((from, to) =>
    sm.reorder(moveBefore(sm.strategies, (s) => s.id, from, to).map((s) => s.id)),
  );

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft > 4,
      end: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure, ids.length]);

  const scrollBy = (direction: -1 | 1) => {
    const el = scroller.current;
    el?.scrollBy({ left: direction * el.clientWidth * 0.85, behavior: "smooth" });
  };

  const viewed = sm.strategies.find((s) => s.id === view.id) ?? null;

  function save(input: StrategyInput) {
    if (edit.strategy) sm.update(input);
    else sm.add(input);
  }

  const addButton = (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="bg-card"
      onClick={() => setEdit({ open: true, strategy: null })}
    >
      <Plus className="size-4" /> Add strategy
    </Button>
  );

  return (
    <SectionCard
      title="Strategy Models"
      className={className}
      action={
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-8 bg-card"
            aria-label="Scroll strategies left"
            disabled={!edges.start}
            onClick={() => scrollBy(-1)}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-8 bg-card"
            aria-label="Scroll strategies right"
            disabled={!edges.end}
            onClick={() => scrollBy(1)}
          >
            <ChevronRight className="size-4" />
          </Button>
          {addButton}
        </div>
      }
    >
      {sm.loading ? (
        <div className="h-44 animate-pulse rounded-xl bg-muted/40 motion-reduce:animate-none" />
      ) : sm.failed ? (
        <div className="grid place-items-center gap-3 p-8 text-center">
          <p className="font-medium">Couldn't load your strategies</p>
          <Button type="button" variant="outline" className="bg-card" onClick={sm.retry}>
            Try again
          </Button>
        </div>
      ) : sm.strategies.length === 0 ? (
        <button
          type="button"
          onClick={() => setEdit({ open: true, strategy: null })}
          className="surface-inset flex w-full flex-col items-center gap-2 border-dashed p-8 text-sm text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
        >
          <span className="grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground">
            <Target className="size-5" />
          </span>
          Add your first strategy
        </button>
      ) : (
        <div
          ref={scroller}
          onScroll={measure}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-1"
        >
          {sm.strategies.map((s) => (
            <StrategyCard
              key={s.id}
              strategy={s}
              dragging={drag.dragId === s.id}
              over={drag.overId === s.id}
              dragProps={drag.itemProps(s.id)}
              onOpen={() => setView({ open: true, id: s.id })}
            />
          ))}
        </div>
      )}

      <StrategyViewDialog
        strategy={viewed}
        open={view.open}
        onOpenChange={(open) => setView((v) => ({ ...v, open }))}
        onEdit={() => {
          setView((v) => ({ ...v, open: false }));
          setEdit({ open: true, strategy: viewed });
        }}
        onRemove={() =>
          viewed && setRemoving({ kind: "strategy", id: viewed.id, title: viewed.title })
        }
      />
      <StrategyDialog
        open={edit.open}
        onOpenChange={(open) => setEdit((e) => ({ ...e, open }))}
        strategy={edit.strategy}
        onSave={save}
      />
      <PlaybookRemoveDialog
        target={removing}
        onCancel={() => setRemoving(null)}
        onConfirm={(target) => {
          sm.remove(target.id);
          setRemoving(null);
          setView((v) => ({ ...v, open: false }));
        }}
      />
    </SectionCard>
  );
}
