import { ChevronLeft, ChevronRight, RefreshCw, TrendingDown, TrendingUp } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { SectionCard } from "@/components/common/section-card";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Button } from "@/components/ui/button";
import { useEconomicCalendar } from "@/features/notices/use-economic-calendar";
import {
  beatOrMiss,
  countdown,
  dayKeyPHT,
  dayLabelPHT,
  marketEffect,
  shiftDayKey,
  timePHT,
  type CalendarEvent,
  type CalendarImpact,
  type CalendarSource,
  type MarketEffect,
} from "@/lib/economic-calendar";
import {
  eventsToSave,
  loadPastEvents,
  mergePastEvents,
  savePastEvents,
} from "@/lib/economic-calendar-cache";
import { loadCalendarSource, saveCalendarSource } from "@/lib/economic-calendar-source";
import { cn } from "@/lib/utils";

type ImpactFilter = "high" | "all";
type CurrencyFilter = "USD" | "all";

const IMPACT: Record<CalendarImpact, { label: string; className: string }> = {
  high: { label: "High", className: "bg-loss/15 text-loss" },
  medium: { label: "Medium", className: "bg-chart-3/15 text-chart-3" },
  low: { label: "Low", className: "bg-muted text-muted-foreground" },
  none: { label: "None", className: "bg-muted/50 text-muted-foreground" },
};

const EFFECT: Record<MarketEffect, { label: string; className: string }> = {
  good: { label: "Good for USD", className: "bg-profit/15 text-profit" },
  bad: { label: "Bad for USD", className: "bg-loss/15 text-loss" },
  pending: { label: "Pending", className: "bg-muted text-muted-foreground" },
};

const Pill = ({ className, children }: { className: string; children: string }) => (
  <span
    className={cn("rounded-md px-2 py-0.5 text-[10px] font-medium whitespace-nowrap", className)}
  >
    {children}
  </span>
);

/** Re-renders every 30 seconds, so the "time left" column stays true between refreshes. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(tick);
  }, []);
  return now;
}

function EventRow({ event, now }: { event: CalendarEvent; now: Date }) {
  const left = countdown(event.at, now);
  const imminent =
    left !== "Passed" && event.at !== null && event.at.getTime() - now.getTime() <= 60 * 60_000;
  const trend = beatOrMiss(event.actual, event.forecast);
  const effect = EFFECT[marketEffect(event)];
  return (
    <tr className="border-b last:border-b-0 hover:bg-muted/30">
      <td className="num px-2 py-2 whitespace-nowrap text-muted-foreground">{timePHT(event.at)}</td>
      <td
        className={cn(
          "px-2 py-2 font-medium whitespace-nowrap",
          left === "Passed"
            ? "text-muted-foreground"
            : imminent
              ? "text-chart-3"
              : "text-foreground",
        )}
      >
        {left}
      </td>
      <td className="px-2 py-2 font-medium">
        <span className="inline-flex items-center gap-2">
          {event.currency !== "" && (
            <span className="rounded-md border bg-card px-1.5 py-0.5 text-[10px] font-normal text-muted-foreground">
              {event.currency}
            </span>
          )}
          {event.title}
        </span>
      </td>
      <td className="px-2 py-2">
        <Pill className={IMPACT[event.impact].className}>{IMPACT[event.impact].label}</Pill>
      </td>
      <td className="num px-2 py-2 text-right whitespace-nowrap text-muted-foreground">
        {event.previous || "—"}
      </td>
      <td className="num px-2 py-2 text-right whitespace-nowrap text-muted-foreground">
        {event.forecast || "—"}
      </td>
      <td
        className={cn(
          "num px-2 py-2 text-right font-semibold whitespace-nowrap",
          trend === "up" && "text-profit",
          trend === "down" && "text-loss",
        )}
      >
        <span className="inline-flex items-center gap-1">
          {trend === "up" && <TrendingUp className="size-3" />}
          {trend === "down" && <TrendingDown className="size-3" />}
          {event.actual || "—"}
        </span>
      </td>
      <td className="px-2 py-2">
        <Pill className={effect.className}>{effect.label}</Pill>
      </td>
    </tr>
  );
}

/**
 * The economic calendar: the day's events with time (Philippine time), time left, impact, previous /
 * forecast / actual and what it means for the dollar. Two sources, switched in the header and
 * remembered: Myfxbook (RSS) and Forex Factory (JSON), both fetched by the `economic-calendar`
 * Supabase function. Arrows walk through the days; events that already have an actual are saved in
 * the `economic_events` table, so a past day can still be read after the feed moves on.
 */
export function EconomicCalendarCard() {
  const [source, setSourceState] = useState<CalendarSource>(loadCalendarSource);
  const [impact, setImpact] = useState<ImpactFilter>("high");
  const [currency, setCurrency] = useState<CurrencyFilter>("USD");
  const now = useNow();
  const today = dayKeyPHT(now);
  const [day, setDay] = useState(() => dayKeyPHT(new Date()));
  const [past, setPast] = useState<CalendarEvent[]>([]);
  const [pastLoaded, setPastLoaded] = useState(false);
  const query = useEconomicCalendar(source);

  const setSource = (next: CalendarSource) => {
    setSourceState(next);
    saveCalendarSource(next);
  };

  // The saved days come from Supabase once.
  useEffect(() => {
    let cancelled = false;
    void loadPastEvents().then((saved) => {
      if (cancelled) return;
      setPast((now) => mergePastEvents(saved, now));
      setPastLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep every event that printed an actual, whichever source it came from.
  useEffect(() => {
    if (query.data === undefined || !pastLoaded) return;
    const fresh = eventsToSave(past, query.data);
    if (fresh.length === 0) return;
    setPast((saved) => mergePastEvents(saved, fresh));
    void savePastEvents(fresh);
    // `past` is read only to see what is new; the write itself updates it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.data, pastLoaded]);

  const rows = useMemo(() => {
    const byId = new Map<string, CalendarEvent>();
    for (const e of past) byId.set(e.id, e);
    for (const e of query.data ?? []) byId.set(e.id, e); // live wins: it may have just printed
    return [...byId.values()]
      .filter(
        (e) =>
          e.at !== null &&
          dayKeyPHT(e.at) === day &&
          e.id.startsWith(`${source}|`) &&
          (currency === "all" || e.currency === "USD") &&
          (impact === "all" || e.impact === "high"),
      )
      .sort((a, b) => (a.at?.getTime() ?? 0) - (b.at?.getTime() ?? 0));
  }, [past, query.data, day, source, currency, impact]);

  const isToday = day === today;
  const isPast = day < today;
  const updated = query.dataUpdatedAt > 0 ? new Date(query.dataUpdatedAt) : null;

  return (
    <SectionCard
      title="Economic calendar"
      meta={`${currency === "USD" ? "USD · " : ""}${impact === "high" ? "High impact" : "All impact"}${
        query.isSuccess ? ` · ${rows.length}` : ""
      }${isPast ? " · Historical" : ""}`}
      action={
        <div className="flex items-center gap-2">
          {updated !== null && isToday && (
            <span className="hidden text-[10px] text-muted-foreground md:inline">
              Updated {updated.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
            </span>
          )}
          <SegmentedControl<CalendarSource>
            options={[
              { value: "myfxbook", label: "Myfxbook" },
              { value: "forexfactory", label: "Forex Factory" },
            ]}
            value={source}
            onChange={setSource}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground hover:text-foreground"
            aria-label="Refresh the economic calendar"
            title="Refresh"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            <RefreshCw className={cn("size-4", query.isFetching && "animate-spin")} />
          </Button>
        </div>
      }
    >
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border bg-muted/50 p-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7"
              aria-label="Previous day"
              onClick={() => setDay((d) => shiftDayKey(d, -1))}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <button
              type="button"
              aria-label="Jump to today"
              onClick={() => setDay(today)}
              className={cn(
                "min-w-24 rounded-md px-2 py-1 text-xs font-medium",
                isToday ? "text-chart-3" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {isToday ? "Today" : dayLabelPHT(day)}
            </button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7"
              aria-label="Next day"
              onClick={() => setDay((d) => shiftDayKey(d, 1))}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
          <SegmentedControl<ImpactFilter>
            options={[
              { value: "high", label: "High impact" },
              { value: "all", label: "All" },
            ]}
            value={impact}
            onChange={setImpact}
          />
          <SegmentedControl<CurrencyFilter>
            options={[
              { value: "USD", label: "USD" },
              { value: "all", label: "All currencies" },
            ]}
            value={currency}
            onChange={setCurrency}
          />
        </div>

        {query.isPending && rows.length === 0 ? (
          <div className="grid gap-2" aria-busy="true">
            {[0, 1, 2, 3].map((n) => (
              <div key={n} className="h-10 animate-pulse rounded-lg bg-muted/50" />
            ))}
          </div>
        ) : query.isError && rows.length === 0 ? (
          <div className="surface-inset grid justify-items-center gap-3 p-8 text-center text-sm">
            <p className="text-muted-foreground">{query.error.message}</p>
            <Button type="button" variant="outline" size="sm" onClick={() => void query.refetch()}>
              Try again
            </Button>
          </div>
        ) : rows.length === 0 ? (
          <div className="surface-inset grid place-items-center p-8 text-sm text-muted-foreground">
            {isPast
              ? "No saved events for this day."
              : "No events for this day with these filters."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-xs">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="px-2 py-2 text-left font-medium whitespace-nowrap">Time (PHT)</th>
                  <th className="px-2 py-2 text-left font-medium whitespace-nowrap">Time left</th>
                  <th className="px-2 py-2 text-left font-medium">Event</th>
                  <th className="px-2 py-2 text-left font-medium">Impact</th>
                  <th className="px-2 py-2 text-right font-medium">Previous</th>
                  <th className="px-2 py-2 text-right font-medium">Forecast</th>
                  <th className="px-2 py-2 text-right font-medium">Actual</th>
                  <th className="px-2 py-2 text-left font-medium whitespace-nowrap">
                    Market effect
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => (
                  <EventRow key={e.id} event={e} now={now} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </SectionCard>
  );
}
