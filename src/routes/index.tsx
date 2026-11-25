import { createFileRoute } from "@tanstack/react-router";
import { PAGES } from "@/config/pages";
import { DashboardPage } from "@/features/dashboard/dashboard-page";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => pageHead(PAGES.dashboard),
  component: DashboardPage,
});
