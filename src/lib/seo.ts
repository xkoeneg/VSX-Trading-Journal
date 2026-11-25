import { siteConfig } from "@/config/site";
import type { PageMeta } from "@/config/pages";

/** Standard <head> meta for a page route: `head: () => pageHead(PAGES.trades)` */
export function pageHead(page: Pick<PageMeta, "title" | "description">) {
  const title = `${page.title} — ${siteConfig.name}`;
  return {
    meta: [
      { title },
      { name: "description", content: page.description },
      { property: "og:title", content: title },
      { property: "og:description", content: page.description },
    ],
  };
}
