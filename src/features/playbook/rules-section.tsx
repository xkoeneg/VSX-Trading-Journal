import { Plus, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Button } from "@/components/ui/button";
import { PillarCard } from "@/features/playbook/pillar-card";
import { PillarDialog } from "@/features/playbook/pillar-dialog";
import { PlaybookEmpty } from "@/features/playbook/playbook-empty";
import { PlaybookRemoveDialog, type RemoveTarget } from "@/features/playbook/remove-dialog";
import { RuleDialog } from "@/features/playbook/rule-dialog";
import { dividerInput, inputFromDraft, type RuleDraft } from "@/lib/playbook";
import { cn } from "@/lib/utils";
import { usePlaybook } from "@/providers/use-playbook";
import {
  PILLARS_PER_ROW,
  type PillarInput,
  type PillarsPerRow,
  type PlaybookItem,
  type PlaybookPillar,
} from "@/types/playbook";

const PER_ROW_OPTIONS = PILLARS_PER_ROW.map((n) => ({ value: String(n), label: String(n) }));

/** Columns of the pillar grid; below `lg` the pillars always stack. */
const GRID: Record<PillarsPerRow, string> = {
  1: "",
  2: "lg:grid-cols-2",
  3: "lg:grid-cols-2 xl:grid-cols-3",
};

/**
 * "Trading Rules": the user's rules, filed under pillars, each rule with a severity, a lesson
 * learned and its own look. Everything is edited right on the page (add rule / divider / pillar,
 * edit, delete with a confirm); the layout choice (pillars per row) is saved too.
 */
export function RulesSection() {
  const pb = usePlaybook();
  const [rule, setRule] = useState<{ open: boolean; item: PlaybookItem | null; pillarId: string }>({
    open: false,
    item: null,
    pillarId: "",
  });
  const [pillar, setPillar] = useState<{ open: boolean; pillar: PlaybookPillar | null }>({
    open: false,
    pillar: null,
  });
  const [removing, setRemoving] = useState<RemoveTarget | null>(null);

  const openRule = (item: PlaybookItem | null, pillarId?: string) =>
    setRule({ open: true, item, pillarId: pillarId ?? pb.pillars[0]?.id ?? "" });
  const openPillar = (target: PlaybookPillar | null) => setPillar({ open: true, pillar: target });

  function saveRule(draft: RuleDraft, id: string | null) {
    if (id === null) pb.addItem(inputFromDraft(draft));
    else pb.updateItem(id, inputFromDraft(draft));
    setRule((r) => ({ ...r, open: false }));
  }

  function savePillar(input: PillarInput, id: string | null) {
    if (id === null) pb.addPillar(input);
    else pb.updatePillar(id, input);
    setPillar((p) => ({ ...p, open: false }));
  }

  function confirmRemove(target: RemoveTarget) {
    if (target.kind === "pillar") pb.removePillar(target.id);
    else pb.removeItem(target.id);
    setRemoving(null);
  }

  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <ShieldCheck className="size-4 text-primary" /> Trading Rules
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          {pb.pillars.length > 0 && (
            <div className="hidden items-center gap-2 lg:flex">
              <span className="text-xs text-muted-foreground">Per row</span>
              <SegmentedControl
                options={PER_ROW_OPTIONS}
                value={String(pb.pillarsPerRow)}
                onChange={(value) => {
                  const next = PILLARS_PER_ROW.find((n) => String(n) === value);
                  if (next !== undefined) pb.setPillarsPerRow(next);
                }}
              />
            </div>
          )}
          <Button
            type="button"
            variant="outline"
            className="bg-card"
            onClick={() => openPillar(null)}
          >
            <Plus className="size-4" /> Add pillar
          </Button>
          <Button type="button" disabled={pb.pillars.length === 0} onClick={() => openRule(null)}>
            <Plus className="size-4" /> Add rule
          </Button>
        </div>
      </div>

      {pb.loading ? (
        <div className={cn("grid grid-cols-1 gap-4", GRID[pb.pillarsPerRow])}>
          {[0, 1, 2].map((n) => (
            <div key={n} className="glass h-56 animate-pulse motion-reduce:animate-none" />
          ))}
        </div>
      ) : pb.failed ? (
        <div className="glass grid place-items-center gap-3 p-10 text-center">
          <p className="font-medium">Couldn't load your playbook</p>
          <Button type="button" variant="outline" className="bg-card" onClick={pb.retry}>
            Try again
          </Button>
        </div>
      ) : pb.pillars.length === 0 ? (
        <PlaybookEmpty onStarter={pb.addStarterPillars} onCreate={() => openPillar(null)} />
      ) : (
        <div className={cn("grid grid-cols-1 gap-4", GRID[pb.pillarsPerRow])}>
          {pb.pillars.map((p) => {
            const items = pb.itemsOf(p.id);
            return (
              <PillarCard
                key={p.id}
                pillar={p}
                items={items}
                onAddRule={() => openRule(null, p.id)}
                onAddDivider={() => pb.addItem(dividerInput(p.id))}
                onEdit={() => openPillar(p)}
                onRemove={() =>
                  setRemoving({ kind: "pillar", id: p.id, title: p.name, inside: items.length })
                }
                onEditRule={(item) => openRule(item)}
                onRemoveItem={(item) =>
                  setRemoving({ kind: item.type, id: item.id, title: item.title })
                }
                onRenameDivider={(item, label) => pb.updateItem(item.id, { title: label })}
              />
            );
          })}
        </div>
      )}

      <RuleDialog
        open={rule.open}
        onOpenChange={(open) => setRule((r) => ({ ...r, open }))}
        pillars={pb.pillars}
        pillarId={rule.pillarId}
        item={rule.item}
        onSave={saveRule}
      />
      <PillarDialog
        open={pillar.open}
        onOpenChange={(open) => setPillar((p) => ({ ...p, open }))}
        pillar={pillar.pillar}
        onSave={savePillar}
      />
      <PlaybookRemoveDialog
        target={removing}
        onCancel={() => setRemoving(null)}
        onConfirm={confirmRemove}
      />
    </section>
  );
}
