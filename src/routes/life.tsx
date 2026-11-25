import { createFileRoute } from "@tanstack/react-router";
import { PAGES } from "@/config/pages";
import { LifePage } from "@/features/life/life-page";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/life")({
  head: () => pageHead(PAGES.life),
  component: LifePage,
});
