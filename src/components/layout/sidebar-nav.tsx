import { Fragment, useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { navGroups } from "@/config/navigation";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useTrades } from "@/providers/trades-provider";
import { useNotebookCount } from "@/providers/use-notebook-count";
import { useNotices } from "@/providers/use-notices";
import { useWiki } from "@/providers/use-wiki";

/** The pill after a label: the number of things on that page, as a quiet number (green on the open page). */
function Badge({ text, active }: { text: string; active: boolean }) {
  return (
    <span
      className={cn(
        "num rounded-full px-1.5 py-px text-[10px] font-medium",
        active ? "bg-primary/15 text-primary" : "bg-foreground/10 text-muted-foreground",
      )}
    >
      {text}
    </span>
  );
}

/**
 * The grouped, collapsible links of config/navigation.ts.
 *
 * Collapsing is seamless because NOTHING here changes size or position in one jump: every link is
 * full width and keeps the same height, and only paddings, opacities and the group label's height
 * change, all with the same `duration-200 ease-linear` as the sidebar's own width. So at every
 * frame the icon is exactly where the width says it should be, and the labels are simply clipped
 * by the shrinking link (a 36px link in the 48px rail: 4px, a 28px icon chip, 4px) while they fade.
 * The two shapes are driven by CSS from the sidebar's `data-collapsible` state, so a phone's sheet
 * (never collapsed) is always the full one.
 */
export function SidebarNav({ collapsed }: { collapsed: boolean }) {
  const path = useRouterState({ select: (r) => r.location.pathname });
  const { trades } = useTrades();
  const { notices } = useNotices();
  const { entries: wikiEntries } = useWiki();
  const notebookCount = useNotebookCount();
  // Every pill is the real number of things on its page (hidden at 0), never a fixed word.
  const counts: Partial<Record<string, number>> = {
    "/trades": trades.length,
    "/notices": notices.length,
    "/wiki": wikiEntries.length,
    "/notebook": notebookCount ?? 0,
  };
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(navGroups.map((g) => [g.id, true] as const)),
  );

  // Always expand the group that contains the current page.
  useEffect(() => {
    const group = navGroups.find((g) => g.items.some((i) => i.to === path));
    if (group) setOpenGroups((s) => (s[group.id] ? s : { ...s, [group.id]: true }));
  }, [path]);

  return (
    <>
      {navGroups.map((group, index) => (
        <Fragment key={group.id}>
          {index > 0 && (
            <div
              aria-hidden
              className="mx-auto h-px w-0 bg-sidebar-border opacity-0 transition-[width,margin,opacity] duration-200 ease-linear group-data-[collapsible=icon]:my-1 group-data-[collapsible=icon]:w-5 group-data-[collapsible=icon]:opacity-100"
            />
          )}
          <Collapsible
            className="group/collapsible"
            open={collapsed ? true : !!openGroups[group.id]}
            onOpenChange={(v) => setOpenGroups((s) => ({ ...s, [group.id]: v }))}
          >
            <SidebarGroup className="px-3 py-1.5 transition-[padding] duration-200 ease-linear group-data-[collapsible=icon]:px-1.5">
              <CollapsibleTrigger asChild>
                <SidebarGroupLabel className="h-7 cursor-pointer overflow-hidden px-2 text-[10px] font-semibold tracking-[0.16em] text-muted-foreground/70 uppercase transition-[height,opacity,color] duration-200 ease-linear select-none hover:text-foreground group-data-[collapsible=icon]:mt-0 group-data-[collapsible=icon]:h-0 group-data-[collapsible=icon]:opacity-0">
                  <span className="flex-1">{group.label}</span>
                  <ChevronRight className="size-3 opacity-0 transition-all duration-200 group-hover/collapsible:opacity-100 group-data-[state=open]/collapsible:rotate-90" />
                </SidebarGroupLabel>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <SidebarGroupContent>
                  <SidebarMenu className="gap-0.5">
                    {group.items.map((item) => {
                      const Icon = item.page.icon;
                      const active = path === item.to;
                      const count = counts[item.to] ?? 0;
                      const badge = count > 0 ? (count > 99 ? "99+" : String(count)) : undefined;
                      return (
                        <SidebarMenuItem key={item.to}>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Link
                                to={item.to}
                                aria-current={active ? "page" : undefined}
                                className={cn(
                                  "group/item relative flex h-9 w-full items-center gap-3 overflow-hidden rounded-xl pr-2 pl-2.5 text-[13px] font-medium text-sidebar-foreground/70 outline-none",
                                  "transition-[padding,background-color,color,box-shadow] duration-200 ease-linear",
                                  "group-data-[collapsible=icon]:pr-1 group-data-[collapsible=icon]:pl-1",
                                  "hover:bg-sidebar-accent/60 hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                                  active &&
                                    "bg-sidebar-accent text-sidebar-accent-foreground shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--primary)_22%,transparent)]",
                                )}
                              >
                                {active && (
                                  <span
                                    aria-hidden
                                    className="absolute top-2 bottom-2 left-0 w-0.5 rounded-full bg-primary shadow-[0_0_10px_var(--primary)] transition-opacity duration-200 group-data-[collapsible=icon]:opacity-0"
                                  />
                                )}
                                <span
                                  className={cn(
                                    "relative grid size-7 shrink-0 place-items-center rounded-lg transition-colors duration-200 group-data-[collapsible=icon]:bg-transparent!",
                                    active
                                      ? "bg-primary/15 text-primary"
                                      : "text-muted-foreground group-hover/item:bg-background/40 group-hover/item:text-foreground",
                                  )}
                                >
                                  <Icon className="size-4" />
                                </span>
                                <span className="min-w-0 flex-1 truncate whitespace-nowrap transition-opacity duration-150 group-data-[collapsible=icon]:opacity-0">
                                  {item.page.title}
                                </span>
                                {badge && (
                                  <span className="shrink-0 transition-opacity duration-150 group-data-[collapsible=icon]:opacity-0">
                                    <Badge text={badge} active={active} />
                                  </span>
                                )}
                              </Link>
                            </TooltipTrigger>
                            <TooltipContent side="right" align="center" hidden={!collapsed}>
                              {item.page.title}
                            </TooltipContent>
                          </Tooltip>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </CollapsibleContent>
            </SidebarGroup>
          </Collapsible>
        </Fragment>
      ))}
    </>
  );
}
