import { Page } from "@/components/common/page";
import { PAGES } from "@/config/pages";
import { AccountsCard } from "@/features/dashboard/accounts-card";
import { EquityCard } from "@/features/dashboard/equity-card";
import { MetricsGrid } from "@/features/dashboard/metrics-grid";
import { RecentTradesCard } from "@/features/dashboard/recent-trades-card";

export function DashboardPage() {
  return (
    <Page eyebrow="Good afternoon, trader" title={PAGES.dashboard.title}>
      <EquityCard />
      <MetricsGrid />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <AccountsCard className="lg:col-span-2" />
        <RecentTradesCard className="lg:col-span-3" />
      </div>
    </Page>
  );
}
