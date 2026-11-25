import { useQueries } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useEconomicCalendar } from "@/features/notices/use-economic-calendar";
import { mergeCalendars } from "@/lib/economic-calendar";
import { useCalendarSource } from "@/lib/economic-calendar-source";
import { holidaysQuery } from "@/lib/market-holidays";
import {
  forgetCleared,
  loadNotificationState,
  saveNotificationState,
  type NotificationState,
} from "@/lib/notification-state";
import {
  badgeTone,
  buildNotifications,
  sessionTimings,
  type AppNotification,
} from "@/lib/notifications";
import { useAccounts } from "@/providers/accounts-provider";
import { useNotificationSettings } from "@/providers/use-notification-settings";
import { useTrades } from "@/providers/trades-provider";
import type { PublicHoliday, SessionCountry } from "@/types/notices";

const COUNTRIES: SessionCountry[] = ["JP", "GB", "US"];
/** At most this many pop-ups at once; the rest are in the bell. */
const MAX_POPUPS = 3;

export type NewsStatus = "off" | "loading" | "unavailable" | "ready";

/** Re-reads the clock every 30 seconds: the heads-ups count in minutes. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

function showDesktop(item: AppNotification): boolean {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return false;
  try {
    new Notification(item.title, { body: item.body, tag: item.id });
    return true;
  } catch {
    return false;
  }
}

function showToast(item: AppNotification): void {
  const options = { description: item.body, id: item.id };
  if (item.tone === "danger") toast.error(item.title, options);
  else if (item.tone === "warning") toast.warning(item.title, options);
  else if (item.tone === "profit") toast.success(item.title, options);
  else toast(item.title, options);
}

/**
 * The bell's data: what is going on right now (news, sessions, recap, rule breaks, account limits),
 * how many of those are unread, and the pop-ups. A new item pops up once (a toast, or a desktop
 * notification when the tab is in the background and the person allowed it). Used by the bell only.
 */
export function useNotifications() {
  const [settings] = useNotificationSettings();
  const now = useNow();
  const { accounts, payouts } = useAccounts();
  const { trades } = useTrades();

  // Both sources are read, so a red folder one of them has is not missed when the other is the one
  // picked in the calendar. The picked source wins when both list the same release.
  const source = useCalendarSource();
  const picked = useEconomicCalendar(source);
  const other = useEconomicCalendar(
    source === "myfxbook" ? "forexfactory" : "myfxbook",
    settings.news,
  );
  const calendar = useMemo(
    () =>
      picked.data === undefined && other.data === undefined
        ? null
        : mergeCalendars(picked.data ?? [], other.data ?? []),
    [picked.data, other.data],
  );
  const holidays = useQueries({
    queries: COUNTRIES.map((c) => holidaysQuery(now.getFullYear(), c)),
  });
  const [jp, gb, us] = [holidays[0]?.data, holidays[1]?.data, holidays[2]?.data];

  const sessions = useMemo(() => {
    const byCountry: Partial<Record<SessionCountry, PublicHoliday[]>> = {};
    if (jp) byCountry.JP = jp;
    if (gb) byCountry.GB = gb;
    if (us) byCountry.US = us;
    return sessionTimings(now, byCountry);
  }, [now, jp, gb, us]);

  const { items, highImpact } = useMemo(
    () =>
      buildNotifications({
        now,
        settings,
        calendar,
        sessions,
        trades,
        accounts,
        payouts,
      }),
    [now, settings, calendar, sessions, trades, accounts, payouts],
  );

  const newsStatus: NewsStatus = !settings.news
    ? "off"
    : calendar !== null
      ? "ready"
      : picked.isPending || other.isPending
        ? "loading"
        : "unavailable";

  const state = useRef<NotificationState>(loadNotificationState());
  const [read, setRead] = useState(() => new Set(state.current.read));
  const [arrived, setArrived] = useState(state.current.arrived);

  // A limit, rule break or recap that is gone is forgotten, so when it comes back (a trade was
  // deleted and the same one logged again) it is new again: unread, and it pops up.
  useEffect(() => {
    const next = forgetCleared(state.current, new Set(items.map((i) => i.id)));
    if (next === null) return;
    state.current = next;
    saveNotificationState(next);
    setRead(new Set(next.read));
    setArrived(next.arrived);
  }, [items]);

  // Remember when each notification first showed up: the latest one decides the badge colour.
  useEffect(() => {
    const added = items.filter((i) => state.current.arrived[i.id] === undefined);
    if (added.length === 0) return;
    const at = Date.now();
    const next = { ...state.current.arrived, ...Object.fromEntries(added.map((i) => [i.id, at])) };
    state.current = { ...state.current, arrived: next };
    saveNotificationState(state.current);
    setArrived(next);
  }, [items]);

  const markAllRead = useCallback(() => {
    setRead((prev) => {
      const next = new Set([...prev, ...items.map((i) => i.id)]);
      state.current = { ...state.current, read: [...next] };
      saveNotificationState(state.current);
      return next;
    });
  }, [items]);

  // New alert items pop up once. The ref is updated first, so a double run never repeats one.
  useEffect(() => {
    const fresh = items.filter((i) => i.alert && !state.current.alerted.includes(i.id));
    if (fresh.length === 0) return;
    state.current = {
      ...state.current,
      alerted: [...state.current.alerted, ...fresh.map((i) => i.id)],
    };
    saveNotificationState(state.current);

    const hidden = document.visibilityState === "hidden";
    fresh.slice(0, MAX_POPUPS).forEach((item) => {
      if (hidden && settings.desktop && showDesktop(item)) return;
      showToast(item);
    });
    if (fresh.length > MAX_POPUPS) {
      toast(`${fresh.length - MAX_POPUPS} more in your notifications`);
    }
  }, [items, settings.desktop]);

  const unread = items.filter((i) => !read.has(i.id)).length;
  const tone = badgeTone(items, read, arrived);
  return {
    now,
    items,
    read,
    unread,
    tone,
    markAllRead,
    highImpact,
    newsStatus,
    anyOn:
      settings.news || settings.sessions || settings.recap || settings.breach || settings.limits,
  };
}
