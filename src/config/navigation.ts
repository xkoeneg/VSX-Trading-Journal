import type { FileRouteTypes } from "@/routeTree.gen";
import { PAGES, type PageMeta } from "@/config/pages";

export interface NavItem {
  page: PageMeta;
  /** Must match a file in src/routes (type-checked). */
  to: FileRouteTypes["to"];
}

export interface NavGroup {
  id: string;
  label: string;
  items: readonly NavItem[];
}

/**
 * Sidebar structure. To add a page: create the route + feature, add it to
 * PAGES (config/pages.ts), then add one line here.
 * NOTE: the number pill next to a page is never written here: it is the real count of what is on
 * that page (Trade History, Market Notices, Knowledge Wiki, Notebook), worked out in
 * sidebar-nav.tsx, so it can never say "New" about something you have already seen.
 */
export const navGroups: readonly NavGroup[] = [
  {
    id: "trading",
    label: "Trading",
    items: [
      { page: PAGES.dashboard, to: "/" },
      { page: PAGES.trades, to: "/trades" },
      { page: PAGES.calendar, to: "/calendar" },
    ],
  },
  {
    id: "discipline",
    label: "Discipline",
    items: [
      { page: PAGES.discipline, to: "/discipline" },
      { page: PAGES.playbook, to: "/playbook" },
      { page: PAGES.life, to: "/life" },
    ],
  },
  {
    id: "resources",
    label: "Resources",
    items: [
      { page: PAGES.notices, to: "/notices" },
      { page: PAGES.wiki, to: "/wiki" },
      { page: PAGES.notebook, to: "/notebook" },
    ],
  },
];
