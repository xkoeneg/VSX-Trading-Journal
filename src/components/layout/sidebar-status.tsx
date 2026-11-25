import { useQueries } from "@tanstack/react-query";
import { CalendarClock, Flame, Globe, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { GlowDot } from "@/components/common/glow-dot";
import { MarqueeText } from "@/components/common/marquee-text";
import { useEconomicCalendar } from "@/features/notices/use-economic-calendar";
import { dayStatuses, dayStreaks } from "@/lib/discipline";
import { countdown, highImpactToday, timePHT } from "@/lib/economic-calendar";
import { useCalendarSource } from "@/lib/economic-calendar-source";
import { holidaysQuery } from "@/lib/market-holidays";
import { MARKET_SESSIONS, formatLeft, sessionStatus } from "@/lib/market-sessions";
import { cn } from "@/lib/utils";
import { useVisibleTrades } from "@/providers/use-visible-trades";
import type { PublicHoliday, SessionCountry } from "@/types/notices";

const COUNTRIES: SessionCountry[] = ["JP", "GB", "US"];
const SLIDE_MS = 6000;

interface Slide {
  key: string;
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  unit?: string;
  /** A session is open: a green dot sits before the label. */
  live?: boolean;
  note: ReactNode;
  /** One line for the collapsed rail's tooltip. */
  title: string;
}

/** Re-reads the clock every 30 seconds: the countdowns are in minutes. */
function useMinuteNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

/** The three facts, from real data: the clean-day streak, the open session, today's red news. */
function useSlides(): Slide[] {
  const now = useMinuteNow();
  const trades = useVisibleTrades();
  const streak = useMemo(() => dayStreaks(dayStatuses(trades)).current, [trades]);

  const holidays = useQueries({
    queries: COUNTRIES.map((c) => holidaysQuery(now.getFullYear(), c)),
  });
  const byCountry: Partial<Record<SessionCountry, PublicHoliday[]>> = {};
  COUNTRIES.forEach((c, i) => {
    const data = holidays[i]?.data;
    if (data) byCountry[c] = data;
  });
  const states = MARKET_SESSIONS.map((def) => ({ def, s: sessionStatus(def, now, byCountry) }));
  const open = states.filter((x) => x.s.kind === "open");
  const soonest = states
    .filter((x) => x.s.minutesLeft !== null)
    .sort((a, b) => (a.s.minutesLeft ?? 0) - (b.s.minutesLeft ?? 0))[0];

  const source = useCalendarSource();
  const calendar = useEconomicCalendar(source);
  const news = calendar.data === undefined ? null : highImpactToday(calendar.data, now);

  const session: Slide =
    open.length > 0
      ? {
          key: "session",
          icon: Globe,
          label: "Market session",
          value: open.map((x) => x.def.cityLabel).join(" + "),
          live: true,
          note: `${open.some((x) => x.s.inKillzone) ? "Killzone · " : ""}closes in ${formatLeft(
            Math.min(...open.map((x) => x.s.minutesLeft ?? 0)),
          )}`,
          title: `${open.map((x) => x.def.cityLabel).join(" + ")} open`,
        }
      : {
          key: "session",
          icon: Globe,
          label: "Market session",
          value: "Closed",
          note: soonest
            ? `${soonest.def.cityLabel} opens in ${formatLeft(soonest.s.minutesLeft ?? 0)}`
            : "No session soon",
          title: "Markets closed",
        };

  return [
    {
      key: "streak",
      icon: Flame,
      label: "Rules streak",
      value: streak,
      unit: streak === 1 ? "day" : "days",
      note: streak > 0 ? "following your rules" : "no clean day yet",
      title: `${streak} day rules streak`,
    },
    session,
    {
      key: "news",
      icon: CalendarClock,
      label: "High impact today",
      value: news === null ? "—" : news.count,
      unit: news === null ? "" : "USD",
      note:
        news === null
          ? calendar.isPending
            ? "loading the calendar…"
            : "calendar unavailable"
          : news.next !== null
            ? `Next ${timePHT(news.next.at)} · in ${countdown(news.next.at, now)}`
            : news.count > 0
              ? "all out for today"
              : "no red folders today",
      title: news === null ? "High impact news" : `${news.count} high impact news today`,
    },
  ];
}

/**
 * The sidebar footer: one card that turns by itself through three live facts (the rules streak, the
 * market session that is open and today's high-impact news), with a dot per slide. It pauses while
 * the pointer is on it and a dot picks a slide. Collapsed, it is one tile with the slide's icon.
 */
export function SidebarStatus() {
  const slides = useSlides();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const current = slides[index % slides.length] ?? slides[0];

  useEffect(() => {
    if (paused) return;
    const id = window.setTimeout(() => setIndex((i) => (i + 1) % slides.length), SLIDE_MS);
    return () => window.clearTimeout(id);
  }, [index, paused, slides.length]);

  if (current === undefined) return null;
  const Icon = current.icon;

  return (
    <>
      <div className="-m-3 max-h-44 overflow-hidden p-3 opacity-100 transition-[max-height,opacity] duration-200 ease-linear group-data-[collapsible=icon]:max-h-0 group-data-[collapsible=icon]:opacity-0">
        <div
          className="glass relative overflow-hidden p-3.5 whitespace-nowrap shadow-(--sidebar-card-shadow)!"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          <span
            aria-hidden
            className="pointer-events-none absolute -top-10 -right-10 size-28 rounded-full bg-primary/15 blur-2xl"
          />
          <div
            key={current.key}
            aria-live="polite"
            className="relative animate-in fade-in slide-in-from-right-2 duration-300"
          >
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/25">
                <Icon className="size-5" />
              </span>
              <div className="min-w-0 leading-tight">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                  {current.live ? <GlowDot className="size-1.5" /> : null}
                  {current.label}
                </div>
                <MarqueeText className="num mt-0.5 text-xl leading-none font-semibold tracking-tight">
                  {current.value}
                  {current.unit ? (
                    <span className="ml-1 text-xs font-normal text-muted-foreground">
                      {current.unit}
                    </span>
                  ) : null}
                </MarqueeText>
              </div>
            </div>
            <MarqueeText className="mt-3 text-[11px] text-muted-foreground">
              {current.note}
            </MarqueeText>
          </div>
          <div className="relative mt-2.5 flex items-center justify-center gap-1.5">
            {slides.map((s, i) => (
              <button
                key={s.key}
                type="button"
                aria-label={`Show ${s.label}`}
                aria-current={i === index}
                onClick={() => setIndex(i)}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  i === index
                    ? "w-5 bg-primary shadow-[0_0_8px_-1px_var(--primary)]"
                    : "w-1.5 bg-muted hover:bg-muted-foreground/40",
                )}
              />
            ))}
          </div>
        </div>
      </div>
      <div
        title={current.title}
        className="grid max-h-0 place-items-center overflow-hidden opacity-0 transition-[max-height,opacity] duration-200 ease-linear group-data-[collapsible=icon]:max-h-9 group-data-[collapsible=icon]:opacity-100"
      >
        <div className="grid size-9 place-items-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/25">
          <Icon className="size-4" />
        </div>
      </div>
    </>
  );
}
