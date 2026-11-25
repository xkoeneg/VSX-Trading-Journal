import { createFileRoute } from "@tanstack/react-router";
import { PAGES } from "@/config/pages";
import { CalendarPage } from "@/features/calendar/calendar-page";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/calendar")({
  head: () => pageHead(PAGES.calendar),
  component: CalendarPage,
});
