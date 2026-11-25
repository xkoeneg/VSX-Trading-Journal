import {
  BookOpen,
  CalendarDays,
  HeartPulse,
  History,
  LayoutDashboard,
  Library,
  Megaphone,
  NotebookPen,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

export interface PageMeta {
  title: string;
  description: string;
  icon: LucideIcon;
}

/**
 * Single source of truth for every page's name, description and icon.
 * Used by: route <head> meta, page headers, placeholders and the sidebar.
 * To rename a page, edit it here only.
 */
export const PAGES = {
  dashboard: {
    title: "Dashboard",
    description: "Your P&L, equity curve, key metrics and recent trades at a glance.",
    icon: LayoutDashboard,
  },
  trades: {
    title: "Trade History",
    description: "Every trade you've logged, searchable and filterable.",
    icon: History,
  },
  calendar: {
    title: "Performance Calendar",
    description: "Daily P&L at a glance across the month.",
    icon: CalendarDays,
  },
  discipline: {
    title: "Discipline Tracker",
    description: "Track how consistently you follow your trading rules.",
    icon: ShieldCheck,
  },
  playbook: {
    title: "Rules Playbook",
    description: "Your setups, entry criteria and risk rules in one place.",
    icon: BookOpen,
  },
  life: {
    title: "Life Discipline Hub",
    description: "Sleep, exercise and focus habits that shape your trading.",
    icon: HeartPulse,
  },
  notices: {
    title: "Market Notices",
    description: "Economic events and market alerts to plan around.",
    icon: Megaphone,
  },
  wiki: {
    title: "Knowledge Wiki",
    description: "Your personal library of trading concepts and lessons.",
    icon: Library,
  },
  notebook: {
    title: "Notebook",
    description: "Free-form notes, reflections and pre-market plans.",
    icon: NotebookPen,
  },
} as const satisfies Record<string, PageMeta>;
