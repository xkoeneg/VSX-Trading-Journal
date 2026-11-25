import { Link } from "@tanstack/react-router";
import { Bell, BellOff, CalendarClock } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { NotificationItem } from "@/features/notifications/notification-item";
import { cn } from "@/lib/utils";
import { countdown, timePHT } from "@/lib/economic-calendar";
import { useNotifications, type NewsStatus } from "@/providers/use-notifications";

/** The pinned "High impact today" line: how many red folders, and the next one. */
function HighImpactRow({
  summary,
  status,
  now,
  onOpen,
}: {
  summary: ReturnType<typeof useNotifications>["highImpact"];
  status: NewsStatus;
  now: Date;
  onOpen: () => void;
}) {
  if (status === "off") return null;
  const note =
    summary === null
      ? status === "loading"
        ? "Loading the calendar…"
        : "Calendar unavailable"
      : summary.next !== null
        ? `Next ${timePHT(summary.next.at)} PHT · ${countdown(summary.next.at, now).toLowerCase()}`
        : summary.count > 0
          ? "All out for today"
          : "No red folders today";
  return (
    <Link
      to="/notices"
      onClick={onOpen}
      className="flex items-center gap-3 border-b px-4 py-3 transition-colors outline-none hover:bg-accent/50 focus-visible:bg-accent/50"
    >
      <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-loss/10 text-loss">
        <CalendarClock className="size-4" />
      </div>
      <div className="grid flex-1 gap-0.5">
        <p className="text-sm font-medium">High impact today</p>
        <p className="text-xs text-muted-foreground">{note}</p>
      </div>
      {summary !== null && (
        <p className="num text-right text-lg leading-none font-semibold">
          {summary.count}
          <span className="ml-1 text-[11px] font-medium text-muted-foreground">
            {summary.currency === "all" ? "all" : summary.currency}
          </span>
        </p>
      )}
    </Link>
  );
}

/**
 * The bell in the top bar: a count of unread items, and a panel with the pinned "High impact today"
 * line and the list. The items count as read when the panel is closed, so the dots show while it is
 * open. What shows up is chosen in Settings → Notifications.
 */
export function NotificationBell() {
  const n = useNotifications();
  const [open, setOpen] = useState(false);

  /** A line was clicked: its page opens, so the panel closes and what it showed counts as read. */
  function close() {
    setOpen(false);
    n.markAllRead();
  }

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) n.markAllRead();
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={n.unread > 0 ? `Notifications, ${n.unread} unread` : "Notifications"}
        >
          <Bell className="size-4" />
          {n.unread > 0 && (
            <span
              className={cn(
                "num absolute top-0.5 right-0.5 grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] leading-none font-semibold text-background",
                n.tone === "bad" ? "bg-loss" : "bg-profit",
              )}
            >
              {n.unread > 9 ? "9+" : n.unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(24rem,calc(100vw-2rem))] gap-0 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h3 className="text-sm font-semibold">Notifications</h3>
          {n.unread > 0 && (
            <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={n.markAllRead}>
              Mark all read
            </Button>
          )}
        </div>
        <HighImpactRow summary={n.highImpact} status={n.newsStatus} now={n.now} onOpen={close} />
        {n.items.length > 0 ? (
          <ul className="max-h-80 divide-y overflow-y-auto">
            {n.items.map((item) => (
              <NotificationItem
                key={item.id}
                item={item}
                unread={!n.read.has(item.id)}
                now={n.now}
                onOpen={close}
              />
            ))}
          </ul>
        ) : (
          <div className="grid justify-items-center gap-2 px-4 py-8 text-center">
            <BellOff className="size-5 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              {n.anyOn
                ? "You're all caught up."
                : "Notifications are off. Turn them on in Settings."}
            </p>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
