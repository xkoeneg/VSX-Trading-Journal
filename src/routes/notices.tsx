import { createFileRoute } from "@tanstack/react-router";
import { PAGES } from "@/config/pages";
import { NoticesPage } from "@/features/notices/notices-page";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/notices")({
  head: () => pageHead(PAGES.notices),
  component: NoticesPage,
});
