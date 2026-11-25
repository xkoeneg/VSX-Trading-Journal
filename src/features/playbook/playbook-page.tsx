import { Page } from "@/components/common/page";
import { PAGES } from "@/config/pages";
import { CreedCard } from "@/features/playbook/creed-card";
import { ProtocolCard } from "@/features/playbook/protocol-card";
import { RulesSection } from "@/features/playbook/rules-section";
import { StrategiesSection } from "@/features/playbook/strategies-section";

/**
 * The Rules Playbook, top to bottom: your strategy models and the Daily Creed side by side, the
 * pre-session protocol, then your trading rules filed under pillars. Each section loads and saves on
 * its own, so one failing never blocks the others.
 */
export function PlaybookPage() {
  return (
    <Page title={PAGES.playbook.title} subtitle={PAGES.playbook.description}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <StrategiesSection className="lg:col-span-2" />
        <CreedCard />
      </div>
      <ProtocolCard />
      <RulesSection />
    </Page>
  );
}
