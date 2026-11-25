import { createFileRoute } from "@tanstack/react-router";
import { PAGES } from "@/config/pages";
import { WikiPage } from "@/features/wiki/wiki-page";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/wiki")({
  head: () => pageHead(PAGES.wiki),
  component: WikiPage,
});
