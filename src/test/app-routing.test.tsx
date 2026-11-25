import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { navGroups } from "@/config/navigation";
import { PAGES } from "@/config/pages";
import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
const makeRouter = () => createRouter({ routeTree, context: { queryClient: new QueryClient() } });

describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const matches = makeRouter().matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("every sidebar link points to a real route", () => {
    const router = makeRouter();
    const urls = navGroups.flatMap((g) => g.items.map((i) => i.to));

    for (const url of urls) {
      expect(router.matchRoutes(url).at(-1)?.routeId, url).not.toBe(rootRouteId);
    }
  });

  it("every page in config/pages.ts appears in the sidebar exactly once", () => {
    const inNav = navGroups.flatMap((g) => g.items.map((i) => i.page.title));

    for (const page of Object.values(PAGES)) {
      expect(
        inNav.filter((t) => t === page.title),
        page.title,
      ).toHaveLength(1);
    }
  });
});
