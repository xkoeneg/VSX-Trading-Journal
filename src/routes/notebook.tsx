import { createFileRoute } from "@tanstack/react-router";
import { PAGES } from "@/config/pages";
import { NotebookPage } from "@/features/notebook/notebook-page";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/notebook")({
  head: () => pageHead(PAGES.notebook),
  component: NotebookPage,
});
