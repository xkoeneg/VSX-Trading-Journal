import { createFileRoute } from "@tanstack/react-router";
import { PAGES } from "@/config/pages";
import { TradesPage } from "@/features/trades/trades-page";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/trades")({
  head: () => pageHead(PAGES.trades),
  component: TradesPage,
});
