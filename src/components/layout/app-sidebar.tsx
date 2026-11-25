import { ProfileMenu } from "@/components/layout/profile-menu";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { SidebarStatus } from "@/components/layout/sidebar-status";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar";

/**
 * The app sidebar: the brand and profile menu on top with a soft green glow behind it, the grouped
 * links, and the status card at the bottom (`SidebarStatus`: the rules streak, the open market session and
 * today's high-impact news, turning by itself). It collapses to a 48px icon rail (the card becomes
 * one tile with the slide's icon). It is seamless: the header, groups and footer only animate their paddings and
 * opacity at the sidebar's own `duration-200 ease-linear`, and nothing jumps in size, so the logo
 * and icons glide with the width. The shapes are switched by CSS, not by JavaScript. All of it uses the theme's sidebar tokens, so light and dark both work.
 */
export function AppSidebar() {
  const { state, isMobile } = useSidebar();
  // The phone's sheet is never an icon rail, even when the desktop one is collapsed.
  const collapsed = state === "collapsed" && !isMobile;
  return (
    <Sidebar collapsible="icon" className="shadow-(--sidebar-shadow) backdrop-blur-xl">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-52 bg-[radial-gradient(70%_100%_at_25%_0%,color-mix(in_oklab,var(--primary)_9%,transparent),transparent)] dark:bg-[radial-gradient(70%_100%_at_25%_0%,color-mix(in_oklab,var(--primary)_16%,transparent),transparent)]"
      />
      <SidebarHeader className="relative px-3 pt-4 pb-3 transition-[padding] duration-200 ease-linear group-data-[collapsible=icon]:px-1.5">
        <ProfileMenu />
      </SidebarHeader>
      <SidebarContent className="relative gap-0 overflow-x-hidden pb-2">
        <SidebarNav collapsed={collapsed} />
      </SidebarContent>
      <SidebarFooter className="relative p-3 transition-[padding] duration-200 ease-linear group-data-[collapsible=icon]:px-1.5">
        <SidebarStatus />
      </SidebarFooter>
    </Sidebar>
  );
}
