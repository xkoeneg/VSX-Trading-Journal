import { Check, Settings2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { FormSection } from "@/components/common/form-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ChallengeDraft } from "@/features/life/use-challenge-draft";
import {
  BUILT_IN_PRESETS,
  configFromTemplate,
  copyConfig,
  findPresetByName,
} from "@/lib/life-presets";
import type { Life } from "@/providers/use-life";

/**
 * "Presets": load a ready-made or saved setup into the form, save the form as a preset (a name
 * that already exists is updated), or open the manager to delete saved ones.
 */
export function PresetBar({
  d,
  life,
  onManage,
}: {
  d: ChallengeDraft;
  life: Life;
  onManage: () => void;
}) {
  const [naming, setNaming] = useState<string | null>(null);
  const { today } = life;

  function load(value: string) {
    const [kind, id] = value.split(":");
    if (kind === "builtin") {
      const template = BUILT_IN_PRESETS.find((t) => t.id === id);
      if (template) d.replace(configFromTemplate(template, today));
    } else {
      const preset = life.state.presets.find((p) => p.id === id);
      if (preset) d.replace(copyConfig(preset.config, today));
    }
  }

  function save() {
    const name = (naming ?? "").trim();
    if (name === "") return;
    const existing = findPresetByName(life.state.presets, name);
    if (existing) {
      life.overwritePreset(existing.id, d.draft);
      toast.success(`Preset “${existing.name}” updated`);
    } else {
      life.savePreset(name, d.draft);
      toast.success(`Preset “${name}” saved`);
    }
    setNaming(null);
  }

  return (
    <FormSection title="Presets">
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-48 flex-1">
          <Select name="preset" value="" onValueChange={load}>
            <SelectTrigger aria-label="Load preset">
              <SelectValue placeholder="Load a preset…" />
            </SelectTrigger>
            <SelectContent>
              {BUILT_IN_PRESETS.map((t) => (
                <SelectItem key={t.id} value={`builtin:${t.id}`}>
                  {t.name} · {t.durationDays} days
                </SelectItem>
              ))}
              {life.state.presets.map((p) => (
                <SelectItem key={p.id} value={`user:${p.id}`}>
                  {p.name} (yours) · {p.config.durationDays} days
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {naming === null ? (
          <Button
            type="button"
            variant="outline"
            className="bg-card"
            onClick={() => setNaming(d.draft.title)}
          >
            Save as preset
          </Button>
        ) : (
          <div className="flex items-center gap-1.5">
            <Input
              name="presetName"
              aria-label="Preset name"
              autoFocus
              className="w-40"
              placeholder="Preset name…"
              value={naming}
              onChange={(e) => setNaming(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  save();
                }
                if (e.key === "Escape") setNaming(null);
              }}
            />
            <Button type="button" size="icon" aria-label="Save preset" onClick={save}>
              <Check className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Cancel saving the preset"
              onClick={() => setNaming(null)}
            >
              <X className="size-4" />
            </Button>
          </div>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Manage presets"
          title="Manage presets"
          onClick={onManage}
        >
          <Settings2 className="size-4" />
        </Button>
      </div>
    </FormSection>
  );
}
