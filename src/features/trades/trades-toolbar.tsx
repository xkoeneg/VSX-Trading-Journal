import { useMemo, useState } from "react";
import { ArrowUpDown, ListFilter, Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TradeDateRange } from "@/features/trades/trade-date-range";
import {
  FILTER_ALL,
  NO_MISTAKES,
  activeFilterCount,
  hasActiveFilters,
  moreFilterCount,
  tradeConfluences,
  tradeEmotions,
  tradeMistakes,
  tradeSessions,
  tradeSetups,
  tradeSymbols,
  tradeTags,
  type TradeFilters,
} from "@/lib/trades";
import { TRADE_ORDERS, type TradeOrder } from "@/lib/trade-order";
import { cn } from "@/lib/utils";
import type { Trade } from "@/types/trading";

const SIDES = [
  { value: "Long", label: "Long" },
  { value: "Short", label: "Short" },
];
const OUTCOMES = [
  { value: "Win", label: "Wins" },
  { value: "Loss", label: "Losses" },
  { value: "BE", label: "Break-even" },
];

const RULES = [
  { value: "followed", label: "Rules followed" },
  { value: "broken", label: "Rules broken" },
  { value: "unmarked", label: "Not marked yet" },
];
const DAYS = [
  { value: "1", label: "Monday" },
  { value: "2", label: "Tuesday" },
  { value: "3", label: "Wednesday" },
  { value: "4", label: "Thursday" },
  { value: "5", label: "Friday" },
  { value: "6", label: "Saturday" },
  { value: "0", label: "Sunday" },
];
const SCREENSHOTS = [
  { value: "with", label: "With charts" },
  { value: "without", label: "No charts" },
];

/** A Select whose first item is "All …"; keeps a stale selection visible so it can't render blank. */
function FilterSelect({
  name,
  allLabel,
  value,
  options,
  onChange,
}: {
  name: string;
  allLabel: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  const stale = value !== FILTER_ALL && !options.some((o) => o.value === value);
  return (
    <Select name={name} value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={allLabel} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={FILTER_ALL}>{allLabel}</SelectItem>
        {stale && <SelectItem value={value}>{value}</SelectItem>}
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

const asOptions = (names: string[]) => names.map((n) => ({ value: n, label: n }));

/** A small typed number for a limit (min / max P&L, min / max R). Empty = no limit. */
function LimitInput({
  name,
  label,
  value,
  onChange,
}: {
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Input
      name={name}
      type="text"
      inputMode="decimal"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={label}
      aria-label={label}
      className="num"
    />
  );
}

/**
 * Search + filters for the trades list. `trades` (already narrowed by the global account filter)
 * only feeds the pick-list options (setup, session, symbol, confluence, mistake, emotion, tag).
 * The first row is always there; the rest (symbol, confluence, mistake, emotion, tag, day,
 * charts, P&L and R limits) opens with "More filters" (it starts open when one of them is on).
 * Below `lg` everything hides behind a "Filters" button.
 * The sort order (newest / oldest first) sits beside the search; it is not a filter, so "Clear"
 * leaves it alone.
 */
export function TradesToolbar({
  trades,
  filters,
  onChange,
  onClear,
  order,
  onOrderChange,
  viewer,
}: {
  trades: Trade[];
  filters: TradeFilters;
  onChange: (patch: Partial<TradeFilters>) => void;
  onClear: () => void;
  order: TradeOrder;
  onOrderChange: (order: TradeOrder) => void;
  /**
   * Set on the read-only viewer page: the filters on things a viewer is never sent (rules, setup,
   * session, confluence, mistake, emotion, tag, charts) are left out, and a friend has no dollar limits.
   */
  viewer?: "investor" | "friend" | undefined;
}) {
  const full = viewer === undefined;
  const dollars = viewer !== "friend";
  const [open, setOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(() => moreFilterCount(filters) > 0);
  const setups = useMemo(() => asOptions(tradeSetups(trades)), [trades]);
  const sessions = useMemo(() => asOptions(tradeSessions(trades)), [trades]);
  const symbols = useMemo(() => asOptions(tradeSymbols(trades)), [trades]);
  const confluences = useMemo(() => asOptions(tradeConfluences(trades)), [trades]);
  const mistakes = useMemo(
    () => [{ value: NO_MISTAKES, label: "No mistakes" }, ...asOptions(tradeMistakes(trades))],
    [trades],
  );
  const emotions = useMemo(() => asOptions(tradeEmotions(trades)), [trades]);
  const tags = useMemo(() => asOptions(tradeTags(trades)), [trades]);
  const count = activeFilterCount(filters);
  const moreCount = moreFilterCount(filters);

  return (
    <div className="mb-4 space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="search"
            type="search"
            value={filters.query}
            onChange={(e) => onChange({ query: e.target.value })}
            placeholder={full ? "Search symbol, setup or notes…" : "Search symbol…"}
            aria-label="Search trades"
            className="pl-9"
          />
        </div>
        <Select name="order" value={order} onValueChange={(v) => onOrderChange(v as TradeOrder)}>
          <SelectTrigger aria-label="Sort trades" className="w-auto shrink-0 gap-2">
            <ArrowUpDown className="size-4 text-muted-foreground" />
            <span className="hidden sm:inline">
              <SelectValue />
            </span>
          </SelectTrigger>
          <SelectContent align="end">
            {TRADE_ORDERS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          type="button"
          variant="outline"
          className="lg:hidden"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <SlidersHorizontal className="size-4" />
          Filters
          {count > 0 && (
            <span className="num rounded-full bg-primary px-1.5 text-[10px] text-primary-foreground">
              {count}
            </span>
          )}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="hidden lg:inline-flex"
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen((o) => !o)}
        >
          <ListFilter className="size-4" />
          More filters
          {moreCount > 0 && (
            <span className="num rounded-full bg-primary px-1.5 text-[10px] text-primary-foreground">
              {moreCount}
            </span>
          )}
        </Button>
        {hasActiveFilters(filters) && (
          <Button type="button" variant="ghost" aria-label="Clear filters" onClick={onClear}>
            <X className="size-4" />
            <span className="hidden sm:inline">Clear</span>
          </Button>
        )}
      </div>
      <div
        className={cn(
          "grid-cols-2 gap-3 md:grid-cols-3 lg:grid lg:grid-cols-6",
          open ? "grid" : "hidden",
        )}
      >
        <FilterSelect
          name="side"
          allLabel="All sides"
          value={filters.side}
          options={SIDES}
          onChange={(side) => onChange({ side: side as TradeFilters["side"] })}
        />
        <FilterSelect
          name="outcome"
          allLabel="All outcomes"
          value={filters.outcome}
          options={OUTCOMES}
          onChange={(outcome) => onChange({ outcome: outcome as TradeFilters["outcome"] })}
        />
        {full && (
          <FilterSelect
            name="rules"
            allLabel="All rules"
            value={filters.rules}
            options={RULES}
            onChange={(rules) => onChange({ rules: rules as TradeFilters["rules"] })}
          />
        )}
        {full && (
          <FilterSelect
            name="setup"
            allLabel="All setups"
            value={filters.setup}
            options={setups}
            onChange={(setup) => onChange({ setup })}
          />
        )}
        {full && (
          <FilterSelect
            name="session"
            allLabel="All sessions"
            value={filters.session}
            options={sessions}
            onChange={(session) => onChange({ session })}
          />
        )}
        <TradeDateRange
          from={filters.from}
          to={filters.to}
          onChange={(from, to) => onChange({ from, to })}
        />
      </div>
      <div
        className={cn(
          "grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6",
          open ? "grid" : "hidden",
          moreOpen ? "lg:grid" : "lg:hidden",
        )}
      >
        <FilterSelect
          name="symbol"
          allLabel="All symbols"
          value={filters.symbol}
          options={symbols}
          onChange={(symbol) => onChange({ symbol })}
        />
        {full && (
          <FilterSelect
            name="confluence"
            allLabel="All confluences"
            value={filters.confluence}
            options={confluences}
            onChange={(confluence) => onChange({ confluence })}
          />
        )}
        {full && (
          <FilterSelect
            name="mistake"
            allLabel="All mistakes"
            value={filters.mistake}
            options={mistakes}
            onChange={(mistake) => onChange({ mistake })}
          />
        )}
        {full && (
          <FilterSelect
            name="emotion"
            allLabel="All emotions"
            value={filters.emotion}
            options={emotions}
            onChange={(emotion) => onChange({ emotion })}
          />
        )}
        {full && (
          <FilterSelect
            name="tag"
            allLabel="All tags"
            value={filters.tag}
            options={tags}
            onChange={(tag) => onChange({ tag })}
          />
        )}
        <FilterSelect
          name="day"
          allLabel="Any weekday"
          value={filters.day}
          options={DAYS}
          onChange={(day) => onChange({ day })}
        />
        {full && (
          <FilterSelect
            name="screenshots"
            allLabel="Charts or not"
            value={filters.screenshots}
            options={SCREENSHOTS}
            onChange={(screenshots) =>
              onChange({ screenshots: screenshots as TradeFilters["screenshots"] })
            }
          />
        )}
        {dollars && (
          <LimitInput
            name="pnlMin"
            label="Min P&L ($)"
            value={filters.pnlMin}
            onChange={(pnlMin) => onChange({ pnlMin })}
          />
        )}
        {dollars && (
          <LimitInput
            name="pnlMax"
            label="Max P&L ($)"
            value={filters.pnlMax}
            onChange={(pnlMax) => onChange({ pnlMax })}
          />
        )}
        <LimitInput
          name="rMin"
          label="Min R"
          value={filters.rMin}
          onChange={(rMin) => onChange({ rMin })}
        />
        <LimitInput
          name="rMax"
          label="Max R"
          value={filters.rMax}
          onChange={(rMax) => onChange({ rMax })}
        />
      </div>
    </div>
  );
}
