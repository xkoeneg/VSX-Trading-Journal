import { Link } from "@tanstack/react-router";
import {
  CalendarClock,
  ChartNoAxesColumn,
  Gauge,
  Globe,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react";
import { countdown } from "@/lib/economic-calendar";
import {
  isBadTone,
  timeAgo,
  type AppNotification,
  type NotificationKind,
  type NotificationTone,
} from "@/lib/notifications";
import { cn } from "@/lib/utils";
import type { FileRouteTypes } from "@/routeTree.gen";

const ICONS: Record<NotificationKind, LucideIcon> = {
  news: CalendarClock,
  session: Globe,
  recap: ChartNoAxesColumn,
  breach: ShieldAlert,
  limit: Gauge,
};

/** The page each kind of notification opens when it is clicked. */
export const NOTIFICATION_ROUTES: Record<NotificationKind, FileRouteTypes["to"]> = {
  news: "/notices",
  session: "/notices",
  recap: "/trades",
  breach: "/discipline",
  limit: "/",
};

/** Tile colors, all theme tokens. */
const TONES: Record<NotificationTone, string> = {
  danger: "bg-loss/10 text-loss",
  warning: "bg-chart-3/15 text-chart-3",
  profit: "bg-profit/10 text-profit",
  info: "bg-primary/10 text-primary",
};

/** One line of the bell's list: tile, title, one line of detail, when, and a dot while unread. */
export function NotificationItem({
  item,
  unread,
  now,
  onOpen,
}: {
  item: AppNotification;
  unread: boolean;
  now: Date;
  /** Called when the line is clicked, after the page is chosen (the bell closes itself). */
  onOpen: () => void;
}) {
  const Icon = ICONS[item.kind];
  const upcoming = item.at.getTime() > now.getTime();
  return (
    <li>
      <Link
        to={NOTIFICATION_ROUTES[item.kind]}
        onClick={onOpen}
        className="flex items-start gap-3 px-4 py-3 transition-colors outline-none hover:bg-accent/50 focus-visible:bg-accent/50"
      >
        <div className={cn("grid size-8 shrink-0 place-items-center rounded-lg", TONES[item.tone])}>
          <Icon className="size-4" />
        </div>
        <div className="grid min-w-0 flex-1 gap-0.5">
          <p className="truncate text-sm font-medium">{item.title}</p>
          <p className="text-xs text-muted-foreground">{item.body}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2 pt-0.5">
          <span className="num text-[11px] text-muted-foreground">
            {upcoming ? countdown(item.at, now) : timeAgo(item.at, now)}
          </span>
          {unread && (
            <span
              aria-label="Unread"
              className={cn(
                "size-1.5 rounded-full",
                isBadTone(item.tone) ? "bg-loss" : "bg-profit",
              )}
            />
          )}
        </div>
      </Link>
    </li>
  );
}
