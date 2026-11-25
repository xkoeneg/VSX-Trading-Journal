import { useMemo, useState } from "react";
import { Page } from "@/components/common/page";
import { DeleteTradesDialog } from "@/features/trades/delete-trades-dialog";
import { TradeDetailSheet } from "@/features/trades/trade-detail-sheet";
import { TradeDialog } from "@/features/trades/trade-dialog";
import { AdherenceCard } from "@/features/discipline/adherence-card";
import { DisciplineCalendarCard } from "@/features/discipline/discipline-calendar-card";
import { PendingReviewCard } from "@/features/discipline/pending-review-card";
import { PsychologyCard } from "@/features/discipline/psychology-card";
import { ReviewDialog } from "@/features/discipline/review-dialog";
import { RuleLogCard } from "@/features/discipline/rule-log-card";
import { StreakCard } from "@/features/discipline/streak-card";
import { PAGES } from "@/config/pages";
import { dayStatuses, disciplineStats, pendingTrades, reviewedTrades } from "@/lib/discipline";
import { useAccounts } from "@/providers/accounts-provider";
import { useVisibleTrades } from "@/providers/use-visible-trades";
import type { Trade } from "@/types/trading";

/**
 * Discipline Tracker: new trades wait in Pending Review (beside the calendar) until their review
 * (rules, emotions, mistakes, evaluation) is saved; then they count in the stats, streak, calendar
 * and the log. A pending trade can be previewed (the Trade History preview) without leaving the page.
 */
export function DisciplinePage() {
  const trades = useVisibleTrades();
  const { accounts } = useAccounts();
  const [review, setReview] = useState<{ open: boolean; trade: Trade | null }>({
    open: false,
    trade: null,
  });

  // The preview is kept as an id, so it follows edits (like in Trade History).
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [edit, setEdit] = useState<{ open: boolean; trade: Trade | null }>({
    open: false,
    trade: null,
  });
  const [toDelete, setToDelete] = useState<Trade[] | null>(null);
  const preview = previewId === null ? null : (trades.find((t) => t.id === previewId) ?? null);

  const pending = useMemo(() => pendingTrades(trades), [trades]);
  const reviewed = useMemo(() => reviewedTrades(trades), [trades]);
  const followed = useMemo(() => reviewed.filter((t) => t.rules === "followed"), [reviewed]);
  const broken = useMemo(() => reviewed.filter((t) => t.rules === "broken"), [reviewed]);
  const stats = useMemo(() => disciplineStats(trades), [trades]);
  const statuses = useMemo(() => dayStatuses(trades), [trades]);

  const accountName = (id: string) => accounts.find((a) => a.id === id)?.name ?? "";
  const openReview = (trade: Trade) => setReview({ open: true, trade });

  return (
    <Page title={PAGES.discipline.title} subtitle={PAGES.discipline.description}>
      <AdherenceCard stats={stats} />
      <StreakCard statuses={statuses} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <DisciplineCalendarCard
          trades={trades}
          statuses={statuses}
          accountName={accountName}
          onOpenTrade={openReview}
          className="lg:col-span-2"
        />
        <PendingReviewCard
          trades={pending}
          accountName={accountName}
          onReview={openReview}
          onPreview={(t) => setPreviewId(t.id)}
        />
      </div>
      <PsychologyCard trades={trades} />
      <RuleLogCard followed={followed} broken={broken} onOpen={openReview} />
      <ReviewDialog
        open={review.open}
        onOpenChange={(open) => setReview((prev) => ({ ...prev, open }))}
        trade={review.trade}
        onOpenTrade={(t) => setPreviewId(t.id)}
      />
      <TradeDetailSheet
        trade={preview}
        onClose={() => setPreviewId(null)}
        onEdit={(t) => {
          setPreviewId(null);
          setEdit({ open: true, trade: t });
        }}
        onDelete={(t) => setToDelete([t])}
      />
      <TradeDialog
        open={edit.open}
        onOpenChange={(open) => setEdit((prev) => ({ ...prev, open }))}
        trade={edit.trade}
      />
      <DeleteTradesDialog
        trades={toDelete}
        onClose={() => setToDelete(null)}
        onDeleted={() => setPreviewId(null)}
      />
    </Page>
  );
}
