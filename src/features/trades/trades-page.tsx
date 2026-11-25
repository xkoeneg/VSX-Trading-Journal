import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Page } from "@/components/common/page";
import { Pager } from "@/components/common/pager";
import { SectionCard } from "@/components/common/section-card";
import { PAGES } from "@/config/pages";
import { DeleteTradesDialog } from "@/features/trades/delete-trades-dialog";
import { TradeDetailSheet } from "@/features/trades/trade-detail-sheet";
import { TradeDialog } from "@/features/trades/trade-dialog";
import { TradeStatsStrip } from "@/features/trades/trade-stats-strip";
import { TradesActions, type TradesView } from "@/features/trades/trades-actions";
import { TradesCards } from "@/features/trades/trades-cards";
import { TradesEmptyState } from "@/features/trades/trades-empty-state";
import { TradesNoMatches } from "@/features/trades/trades-no-matches";
import { TradesTable } from "@/features/trades/trades-table";
import { TradesToolbar } from "@/features/trades/trades-toolbar";
import { useTradeSelection } from "@/features/trades/use-trade-selection";
import { downloadCsv } from "@/lib/download";
import { pageCount, pageSlice } from "@/lib/paginate";
import { sortTrades, type TradeOrder } from "@/lib/trade-order";
import { tradesToCsv } from "@/lib/trades-csv";
import {
  DEFAULT_TRADE_FILTERS,
  dateToDay,
  filterTrades,
  hasActiveFilters,
  tradePositions,
  tradeStats,
  type TradeFilters,
} from "@/lib/trades";
import { useAccounts } from "@/providers/accounts-provider";
import { useTradeScreenshots } from "@/providers/use-trade-screenshots";
import { useVisibleTrades } from "@/providers/use-visible-trades";
import type { Trade } from "@/types/trading";

/** Trades per page: a card is taller than a row, so a card page is shorter. */
const PAGE_SIZE: Record<TradesView, number> = { cards: 12, table: 15 };

export function TradesPage() {
  const trades = useVisibleTrades();
  const { accounts, allAccountsSelected } = useAccounts();
  const { byTrade } = useTradeScreenshots();
  const [filters, setFilters] = useState<TradeFilters>(DEFAULT_TRADE_FILTERS);
  const [view, setView] = useState<TradesView>("cards");
  const [order, setOrder] = useState<TradeOrder>("newest");
  const [page, setPage] = useState(1);
  // The create/edit dialog keeps its last trade while closing, so the form doesn't flip mid-fade.
  const [dialog, setDialog] = useState<{ open: boolean; trade: Trade | null }>({
    open: false,
    trade: null,
  });
  const [detailId, setDetailId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Trade[] | null>(null);

  // The trades that have at least one chart picture (for the "With charts" filter).
  const withScreenshots = useMemo(
    () => new Set([...byTrade].filter(([, shots]) => shots.length > 0).map(([id]) => id)),
    [byTrade],
  );
  const shown = useMemo(
    () => sortTrades(filterTrades(trades, filters, withScreenshots), order),
    [trades, filters, withScreenshots, order],
  );
  const positions = useMemo(() => tradePositions(trades), [trades]);
  const stats = useMemo(() => tradeStats(shown), [shown]);
  const narrowed = hasActiveFilters(filters);
  const selection = useTradeSelection(shown);
  const selecting = selection.selecting && trades.length > 0;
  const detail = detailId === null ? null : (trades.find((t) => t.id === detailId) ?? null);

  const pageSize = PAGE_SIZE[view];
  // The list can shrink under the current page (filters, deleting, account switch): clamp, don't blank.
  const currentPage = Math.min(page, pageCount(shown.length, pageSize));
  const pageTrades = useMemo(
    () => pageSlice(shown, currentPage, pageSize),
    [shown, currentPage, pageSize],
  );

  const patchFilters = (patch: Partial<TradeFilters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
    selection.clear();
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
  const activate = (t: Trade) => (selecting ? selection.toggle(t.id) : setDetailId(t.id));

  const count = (n: number) => `${n} ${n === 1 ? "trade" : "trades"}`;

  // Exports what the filters show (and the global account filter), not just the current page.
  function exportCsv() {
    downloadCsv(`vsx-trades-${dateToDay(new Date())}.csv`, tradesToCsv(shown, accounts));
    toast.success(`${count(shown.length)} exported`);
  }

  return (
    <Page
      title={PAGES.trades.title}
      subtitle={PAGES.trades.description}
      actions={
        trades.length > 0 ? (
          <TradesActions
            view={view}
            onViewChange={changeView}
            exportCount={shown.length}
            onExport={exportCsv}
            selecting={selecting}
            selectedCount={selection.selected.length}
            total={shown.length}
            onStartSelect={selection.start}
            onStopSelect={selection.stop}
            onSelectAll={selection.selectAll}
            onClearSelection={selection.clear}
            onDelete={() => setToDelete(selection.selected)}
          />
        ) : undefined
      }
    >
      <TradeStatsStrip stats={stats} filtered={narrowed} />
      <SectionCard
        title="All Trades"
        meta={narrowed ? `${shown.length} of ${count(trades.length)}` : count(trades.length)}
      >
        {trades.length === 0 ? (
          <TradesEmptyState
            hasAccounts={accounts.length > 0}
            scoped={!allAccountsSelected}
            onLogTrade={() => setDialog({ open: true, trade: null })}
          />
        ) : (
          <>
            <TradesToolbar
              trades={trades}
              filters={filters}
              onChange={patchFilters}
              onClear={clearFilters}
              order={order}
              onOrderChange={changeOrder}
            />
            {shown.length === 0 ? (
              <TradesNoMatches onClear={clearFilters} />
            ) : (
              <>
                {view === "cards" ? (
                  <TradesCards
                    trades={pageTrades}
                    positions={positions}
                    selecting={selecting}
                    selectedIds={selection.selectedIds}
                    onActivate={activate}
                  />
                ) : (
                  <TradesTable
                    trades={pageTrades}
                    positions={positions}
                    selecting={selecting}
                    selectedIds={selection.selectedIds}
                    onActivate={activate}
                    onToggle={selection.toggle}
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

      <TradeDetailSheet
        trade={detail}
        onClose={() => setDetailId(null)}
        onEdit={(t) => {
          setDetailId(null);
          setDialog({ open: true, trade: t });
        }}
        onDelete={(t) => setToDelete([t])}
      />
      <TradeDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
        trade={dialog.trade}
      />
      <DeleteTradesDialog
        trades={toDelete}
        onClose={() => setToDelete(null)}
        onDeleted={() => {
          setDetailId(null);
          selection.stop();
        }}
      />
    </Page>
  );
}
