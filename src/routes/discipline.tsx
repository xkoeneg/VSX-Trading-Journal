import { createFileRoute } from "@tanstack/react-router";
import { PAGES } from "@/config/pages";
import { DisciplinePage } from "@/features/discipline/discipline-page";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/discipline")({
  head: () => pageHead(PAGES.discipline),
  component: DisciplinePage,
});
