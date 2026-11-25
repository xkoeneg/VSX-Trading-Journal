import { useQuery } from "@tanstack/react-query";
import { fetchCalendar, type CalendarSource } from "@/lib/economic-calendar";

const FIVE_MINUTES = 5 * 60_000;

/**
 * The calendar of one source. It asks again every 5 minutes (so a figure that just came out shows
 * up) and not when the tab gets focus; a failure is shown, not retried behind the user's back.
 * `enabled` = false keeps it from asking at all (the notifications read the other source too, but
 * only while they need it).
 */
export function useEconomicCalendar(source: CalendarSource, enabled = true) {
  return useQuery({
    queryKey: ["economic-calendar", source],
    queryFn: () => fetchCalendar(source),
    enabled,
    staleTime: FIVE_MINUTES,
    refetchInterval: FIVE_MINUTES,
    refetchOnWindowFocus: false,
    retry: false,
  });
}
