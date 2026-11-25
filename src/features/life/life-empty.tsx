import { Flame, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ChallengeTemplate } from "@/features/life/challenge-dialog";
import { BUILT_IN_PRESETS } from "@/lib/life-presets";

/** Before any challenge: a call to start one, and the ready-made templates to start from. */
export function LifeEmpty({ onStart }: { onStart: (template: ChallengeTemplate | null) => void }) {
  return (
    <div className="grid gap-6">
      <section className="glass grid place-items-center gap-4 px-6 py-12 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Flame className="size-7" />
        </span>
        <div className="grid gap-1">
          <h2 className="text-xl font-semibold tracking-tight">No active challenge yet</h2>
          <p className="max-w-md text-sm text-muted-foreground">
            Pick a length, list the daily routines you want to keep, and check them off every day.
            Miss one and the day shows red; a re-check token can save it.
          </p>
        </div>
        <Button type="button" onClick={() => onStart(null)}>
          <Settings2 className="size-4" /> Configure challenge
        </Button>
      </section>
      <section className="grid gap-3">
        <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          Or start from a template
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {BUILT_IN_PRESETS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onStart(t)}
              className="glass grid gap-1 p-4 text-left transition-colors hover:border-primary/40"
            >
              <span className="font-semibold">{t.name}</span>
              <span className="num text-xs text-primary">
                {t.durationDays} days · {t.recheckTokens} tokens
              </span>
              <span className="text-xs text-muted-foreground">{t.motto}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
