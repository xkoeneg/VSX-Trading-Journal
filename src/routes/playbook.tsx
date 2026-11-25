import { createFileRoute } from "@tanstack/react-router";
import { PAGES } from "@/config/pages";
import { PlaybookPage } from "@/features/playbook/playbook-page";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/playbook")({
  head: () => pageHead(PAGES.playbook),
  component: PlaybookPage,
});
