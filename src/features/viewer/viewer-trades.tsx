import { useMemo, useState } from "react";
import { Page } from "@/components/common/page";
import { Pager } from "@/components/common/pager";
import { SectionCard } from "@/components/common/section-card";
import { SegmentedControl } from "@/components/common/segmented-control";
import { PAGES } from "@/config/pages";
import { VIEW_OPTIONS, type TradesView } from "@/features/trades/trades-actions";
import { TradesNoMatches } from "@/features/trades/trades-no-matches";
import { TradesToolbar } from "@/features/trades/trades-toolbar";
import { ViewerStatsStrip } from "@/features/viewer/viewer-stats";
import { ViewerTradeCard } from "@/features/viewer/viewer-trade-card";
import { ViewerTradePreview } from "@/features/viewer/viewer-trade-preview";
import { ViewerTradesTable } from "@/features/viewer/viewer-trades-table";
import { pageCount, pageSlice } from "@/lib/paginate";
import { sortTrades, type TradeOrder } from "@/lib/trade-order";
import {
  DEFAULT_TRADE_FILTERS,
  filterTrades,
  hasActiveFilters,
  tradePositions,
  type TradeFilters,
} from "@/lib/trades";
import { tally, viewerAsTrade } from "@/lib/viewer";
import type { ViewerTrade } from "@/types/share";

/** Trades per page: a card is taller than a row, so a card page is shorter. */
const PAGE_SIZE: Record<TradesView, number> = { cards: 12, table: 15 };

const count = (n: number) => `${n} ${n === 1 ? "trade" : "trades"}`;

/**
 * The journal's Trades page, read-only: the same tiles, search and filters, cards or table, pages
 * and trade preview. No add, edit, delete, import, export or select. An investor sees dollars and
 * R, a friend sees R only. Confluences, mistakes and notes are never sent; the only picture is a
 * trade's Execution/Result chart (in its preview).
 */
export function ViewerTrades({ trades, money }: { trades: ViewerTrade[]; money: boolean }) {
  const [filters, setFilters] = useState<TradeFilters>(DEFAULT_TRADE_FILTERS);
  const [view, setView] = useState<TradesView>("cards");
  const [order, setOrder] = useState<TradeOrder>("newest");
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState<string | null>(null);

  // The filters, the sorting and the positions are the journal's own, run on trade-shaped copies.
  const adapted = useMemo(() => trades.map((t) => viewerAsTrade(t, money)), [trades, money]);
  const byId = useMemo(() => new Map(trades.map((t) => [t.id, t])), [trades]);
  const shown = useMemo(
    () => sortTrades(filterTrades(adapted, filters), order).flatMap((t) => byId.get(t.id) ?? []),
    [adapted, filters, order, byId],
  );
  const positions = useMemo(() => tradePositions(adapted), [adapted]);
  const stats = useMemo(() => tally(shown, money), [shown, money]);
  const narrowed = hasActiveFilters(filters);
  const detail = detailId === null ? null : (byId.get(detailId) ?? null);

  const pageSize = PAGE_SIZE[view];
  const currentPage = Math.min(page, pageCount(shown.length, pageSize));
  const pageTrades = useMemo(
    () => pageSlice(shown, currentPage, pageSize),
    [shown, currentPage, pageSize],
  );

  const patchFilters = (patch: Partial<TradeFilters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  };
  const clearFilters = () => patchFilters(DEFAULT_TRADE_FILTERS);
  const changeOrder = (next: TradeOrder) => {
    setOrder(next);
    setPage(1);
  };
  const changeView = (next: TradesView) => {
    setView(next);
    setPage(1);
  };

  return (
    <Page
      title={PAGES.trades.title}
      subtitle={PAGES.trades.description}
      actions={
        trades.length > 0 ? (
          <SegmentedControl options={VIEW_OPTIONS} value={view} onChange={changeView} />
        ) : undefined
      }
    >
      <ViewerStatsStrip stats={stats} filtered={narrowed} />
      <SectionCard
        title="All Trades"
        meta={narrowed ? `${shown.length} of ${count(trades.length)}` : count(trades.length)}
      >
        {trades.length === 0 ? (
          <div className="surface-inset grid place-content-center justify-items-center gap-1 p-8 text-center">
            <p className="text-sm font-medium">No trades yet</p>
            <p className="text-xs text-muted-foreground">
              Nothing has been logged in this journal.
            </p>
          </div>
        ) : (
          <>
            <TradesToolbar
              trades={adapted}
              filters={filters}
              onChange={patchFilters}
              onClear={clearFilters}
              order={order}
              onOrderChange={changeOrder}
              viewer={money ? "investor" : "friend"}
            />
            {shown.length === 0 ? (
              <TradesNoMatches onClear={clearFilters} />
            ) : (
              <>
                {view === "cards" ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {pageTrades.map((t) => (
                      <ViewerTradeCard
                        key={t.id}
                        trade={t}
                        position={positions.get(t.id)}
                        onOpen={() => setDetailId(t.id)}
                      />
                    ))}
                  </div>
                ) : (
                  <ViewerTradesTable
                    trades={pageTrades}
                    positions={positions}
                    money={money}
                    onOpen={(t) => setDetailId(t.id)}
                  />
                )}
                <Pager
                  page={currentPage}
                  pageSize={pageSize}
                  total={shown.length}
                  onPageChange={setPage}
                />
              </>
            )}
          </>
        )}
      </SectionCard>

      <ViewerTradePreview trade={detail} onClose={() => setDetailId(null)} />
    </Page>
  );
}
