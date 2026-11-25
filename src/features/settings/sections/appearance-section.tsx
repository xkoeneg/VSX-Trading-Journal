import { BadgeCheck, Moon, Sun } from "lucide-react";
import { SettingRow } from "@/components/common/setting-row";
import { Switch } from "@/components/ui/switch";
import { runHandThemeTransition } from "@/lib/theme-hand-transition";
import { cn } from "@/lib/utils";
import { useTheme, type Theme } from "@/providers/theme-provider";
import "@/components/layout/theme-toggle.css";

const THEME_OPTIONS = [
  { id: "dark", icon: Moon, label: "Dark", hint: "Sleek charcoal, neon accents" },
  { id: "light", icon: Sun, label: "Light", hint: "Clean and airy" },
] as const satisfies readonly { id: Theme; icon: typeof Moon; label: string; hint: string }[];

export function AppearanceSection() {
  const { theme, setTheme, privacy, setPrivacy } = useTheme();

  /** Same theme = nothing to do. A different one comes in with the skeleton hand. */
  function choose(next: Theme) {
    if (next === theme) return;
    runHandThemeTransition(() => setTheme(next));
  }

  return (
    <section className="grid gap-3">
      <div>
        <h3 className="text-sm font-semibold">Appearance</h3>
        <p className="text-xs text-muted-foreground">
          Choose how VSX looks. Applied everywhere instantly.
        </p>
      </div>
      <div role="radiogroup" aria-label="Theme" className="grid grid-cols-2 gap-3">
        {THEME_OPTIONS.map((opt) => {
          const active = theme === opt.id;
          const Icon = opt.icon;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => choose(opt.id)}
              className={cn(
                "pointer-events-auto relative flex cursor-pointer touch-manipulation flex-col items-start gap-2 rounded-xl border p-4 text-left transition-all outline-none select-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]",
                active
                  ? "border-primary bg-primary/10 ring-1 ring-primary"
                  : "bg-muted/30 hover:border-foreground/20 hover:bg-muted/50",
              )}
            >
              <div className="flex w-full items-center justify-between">
                <Icon className={cn("size-4", active ? "text-primary" : "text-muted-foreground")} />
                {active && <BadgeCheck className="size-4 text-primary" />}
              </div>
              <div>
                <div className="text-sm font-semibold">{opt.label}</div>
                <div className="text-[11px] text-muted-foreground">{opt.hint}</div>
              </div>
            </button>
          );
        })}
      </div>
      <SettingRow
        id="privacy-mode"
        label="Privacy mode"
        description="Blur sensitive figures across the journal (hover to peek)"
      >
        <Switch id="privacy-mode" checked={privacy} onCheckedChange={setPrivacy} />
      </SettingRow>
    </section>
  );
}
