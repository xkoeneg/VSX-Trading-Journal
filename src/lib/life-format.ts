import { formatTradeDate } from "@/lib/format";
import { WEEKDAY_NAMES, weekdayOf } from "@/lib/life";

/** "Nov 15" (with the year when it isn't this year), from a "YYYY-MM-DD" day. */
export const shortDay = (day: string) => formatTradeDate(`${day}T00:00:00`);

/** "Sunday, Nov 15". */
export const longDay = (day: string) => `${WEEKDAY_NAMES[weekdayOf(day)]}, ${shortDay(day)}`;
