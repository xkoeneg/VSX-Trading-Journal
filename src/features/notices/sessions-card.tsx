import { useQueries } from "@tanstack/react-query";
import { Snowflake, Sun, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { GlowDot } from "@/components/common/glow-dot";
import { holidaysQuery } from "@/lib/market-holidays";
import {
  MARKET_SESSIONS,
  clockLabel,
  formatLeft,
  formatPHTWindowLabel,
  sessionStatus,
} from "@/lib/market-sessions";
import { cn } from "@/lib/utils";
import type { PublicHoliday, SessionCountry, SessionStatusKind } from "@/types/notices";

const COUNTRIES: SessionCountry[] = ["JP", "GB", "US"];

/** Status is plain coloured text (no box): the dot, the bar and the countdown carry the rest. */
const STATUS: Record<SessionStatusKind, { label: string; className: string }> = {
  open: { label: "Open", className: "text-profit" },
  closed: { label: "Closed", className: "text-muted-foreground" },
  weekend: { label: "Weekend closed", className: "text-loss" },
  holiday: { label: "Holiday closed", className: "text-chart-3" },
};

/** Ticks every second so the clocks read as live instead of jumping. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

/** "11:07:00 AM" → big "11:07" plus a quiet ":00 AM", so the seconds tick without shouting. */
function Clock({ label }: { label: string }) {
  const m = /^(\d{2}:\d{2})(:\d{2} [AP]M)$/.exec(label);
  if (!m) return <span className="num text-2xl font-semibold">{label}</span>;
  return (
    <span className="num leading-none">
      <span className="text-3xl font-semibold tracking-tight">{m[1]}</span>
      <span className="ml-1 text-sm text-muted-foreground">{m[2]}</span>
    </span>
  );
}

/**
 * Tokyo, London and New York in one strip. Per tile: the name and status, one big live clock, a
 * progress bar and one footer line (the session window in PHT and the countdown). Daylight saving
 * and the killzone are small notes, not boxes. Hours: `lib/market-sessions.ts`. Holidays come from
 * Nager.Date; when that fails the sessions follow their normal hours.
 */
export function SessionsCard() {
  const now = useNow();
  const year = now.getFullYear();
  const holidays = useQueries({ queries: COUNTRIES.map((c) => holidaysQuery(year, c)) });
  const byCountry: Partial<Record<SessionCountry, PublicHoliday[]>> = {};
  COUNTRIES.forEach((c, i) => {
    const data = holidays[i]?.data;
    if (data) byCountry[c] = data;
  });

  return (
    <section
      aria-label="Market sessions"
      className="glass grid grid-cols-1 divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0"
    >
      {MARKET_SESSIONS.map((def) => {
        const s = sessionStatus(def, now, byCountry);
        const status = STATUS[s.kind];
        const open = s.kind === "open";
        return (
          <div key={def.key} className="grid min-w-0 content-start gap-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                {open ? (
                  <GlowDot />
                ) : (
                  <span
                    aria-hidden
                    className="size-2 shrink-0 rounded-full bg-muted-foreground/40"
                  />
                )}
                <h3 className="truncate font-semibold tracking-tight">{def.name}</h3>
              </div>
              <span className={cn("shrink-0 text-xs font-semibold", status.className)}>
                {status.label}
              </span>
            </div>

            <div className="flex items-end justify-between gap-3">
              <div className="grid gap-1.5">
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  {def.cityLabel} time
                  {def.dstTimeZone && (
                    <>
                      <span aria-hidden>·</span>
                      <span className="inline-flex items-center gap-1">
                        {s.inDST ? (
                          <Sun className="size-3 text-chart-3" />
                        ) : (
                          <Snowflake className="size-3 text-chart-2" />
                        )}
                        {s.inDST ? "DST" : "Standard"}
                      </span>
                    </>
                  )}
                </span>
                <Clock label={clockLabel(def.clockTimeZone, now)} />
              </div>
              {s.inKillzone && (
                <span className="inline-flex items-center gap-1 rounded-full bg-chart-3/15 px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap text-chart-3">
                  <Zap className="size-3" />
                  {def.killzoneBadgeLabel}
                </span>
              )}
            </div>

            <div
              role="progressbar"
              aria-label={`${def.name} progress`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(s.progress)}
              className="h-1 overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-1000 ease-linear"
                style={{ width: `${s.progress}%` }}
              />
            </div>

            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span
                className="num truncate"
                title={s.kind === "holiday" ? s.holiday?.localName : undefined}
              >
                {s.kind === "holiday" && s.holiday
                  ? s.holiday.name
                  : formatPHTWindowLabel(s.window)}
              </span>
              {s.minutesLeft !== null && (
                <span className="num shrink-0">
                  {open ? "Closes in" : "Opens in"} {formatLeft(s.minutesLeft)}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}
