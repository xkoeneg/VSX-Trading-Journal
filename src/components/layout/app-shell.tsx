import { useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { TopBar } from "@/components/layout/top-bar";
import { SidebarProvider } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { useScreenshotsSync } from "@/features/tray/tray-sync";
import { TRAY_PATH } from "@/lib/desktop";
import { PreferencesSync } from "@/providers/preferences-sync";

/**
 * Frame around every page: sidebar + top bar + centered content column. The small chart window
 * (`/tray`) gets no frame at all, only its own content. Pictures saved in that window make this
 * one read the list again.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const onTray = useRouterState({ select: (state) => state.location.pathname === TRAY_PATH });
  useScreenshotsSync();
  if (onTray) {
    return (
      <div className="app-backdrop min-h-screen w-full">
        {children}
        <Toaster />
      </div>
    );
  }
  return (
    <SidebarProvider>
      <div className="app-backdrop flex min-h-screen w-full">
        <AppSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar />
          <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 md:p-6 lg:p-8">{children}</main>
        </div>
      </div>
      <PreferencesSync />
      <Toaster />
    </SidebarProvider>
  );
}
