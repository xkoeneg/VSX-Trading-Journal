import { useEffect, useState } from "react";
import type { CalendarSource } from "@/lib/economic-calendar";
import {
  CALENDAR_SOURCE_EVENT as CHANGED,
  CALENDAR_SOURCE_KEY as SOURCE_KEY,
  rememberPreference,
} from "@/lib/preferences";

/** The source the person picked last (Myfxbook until they pick another). */
export function loadCalendarSource(): CalendarSource {
  try {
    return window.localStorage.getItem(SOURCE_KEY) === "forexfactory" ? "forexfactory" : "myfxbook";
  } catch {
    return "myfxbook";
  }
}

/** Remembers the pick and tells the other places that show the calendar (the sidebar). */
export function saveCalendarSource(source: CalendarSource): void {
  rememberPreference(SOURCE_KEY, source);
  window.dispatchEvent(new Event(CHANGED));
}

/** The picked source, kept in step when it is changed anywhere in the app. */
export function useCalendarSource(): CalendarSource {
  const [source, setSource] = useState<CalendarSource>(loadCalendarSource);
  useEffect(() => {
    const sync = () => setSource(loadCalendarSource());
    window.addEventListener(CHANGED, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CHANGED, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return source;
}
