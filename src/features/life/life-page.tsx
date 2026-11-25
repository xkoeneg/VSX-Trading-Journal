import { Plus, Settings2 } from "lucide-react";
import { useState } from "react";
import { Page } from "@/components/common/page";
import { Button } from "@/components/ui/button";
import { ChallengeBanner } from "@/features/life/challenge-banner";
import {
  ChallengeDialog,
  type ChallengeMode,
  type ChallengeTemplate,
} from "@/features/life/challenge-dialog";
import { DailyChecklistCard } from "@/features/life/daily-checklist-card";
import { DayDetailsDialog } from "@/features/life/day-details-dialog";
import { LifeEmpty } from "@/features/life/life-empty";
import { LifeSummary } from "@/features/life/life-summary";
import { ProgressGridCard } from "@/features/life/progress-grid-card";
import { PAGES } from "@/config/pages";
import { useLife } from "@/providers/use-life";

/**
 * Life Discipline Hub: a challenge of N days (sleep, exercise, focus… whatever the user lists)
 * checked off every day. A banner and six numbers on top, today's checklist, then one tile per day
 * of the challenge. Setting it up (or starting a new one) happens in the challenge dialog.
 */
export function LifePage() {
  const life = useLife();
  const [dialog, setDialog] = useState<{
    mode: ChallengeMode;
    template: ChallengeTemplate | null;
  } | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const { state, stats, today } = life;
  const started = state.startDate !== null;
  const open = (mode: ChallengeMode, template: ChallengeTemplate | null = null) =>
    setDialog({ mode, template });

  return (
    <Page
      title={PAGES.life.title}
      subtitle="One challenge, checked off every day."
      actions={
        started && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="bg-card"
              onClick={() => open("edit")}
            >
              <Settings2 className="size-4" /> Edit challenge
            </Button>
            <Button type="button" size="sm" onClick={() => open("configure")}>
              <Plus className="size-4" /> New challenge
            </Button>
          </div>
        )
      }
    >
      {!life.ready ? null : started ? (
        <>
          <ChallengeBanner config={state.config} startDate={state.startDate!} stats={stats} />
          <LifeSummary stats={stats} total={state.config.durationDays} />
          <DailyChecklistCard life={life} />
          <ProgressGridCard stats={stats} today={today} onOpenDay={setDay} />
        </>
      ) : (
        <LifeEmpty onStart={(template) => open("configure", template)} />
      )}
      <ChallengeDialog
        life={life}
        open={dialog !== null}
        mode={dialog?.mode ?? "configure"}
        template={dialog?.template ?? null}
        onOpenChange={(o) => !o && setDialog(null)}
      />
      <DayDetailsDialog life={life} day={day} onClose={() => setDay(null)} />
    </Page>
  );
}
