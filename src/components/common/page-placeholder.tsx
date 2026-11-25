import type { PageMeta } from "@/config/pages";
import { Page } from "@/components/common/page";

/** "Coming soon" body for pages that aren't built yet: <PagePlaceholder page={PAGES.wiki} /> */
export function PagePlaceholder({ page }: { page: PageMeta }) {
  const Icon = page.icon;
  return (
    <Page title={page.title} subtitle={page.description}>
      <div className="glass grid min-h-[360px] place-items-center p-10 text-center">
        <div>
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-accent text-accent-foreground">
            <Icon className="size-6" />
          </div>
          <p className="mt-4 font-medium">Coming soon</p>
          <p className="mt-1 text-sm text-muted-foreground">
            This section is ready to be built out.
          </p>
        </div>
      </div>
    </Page>
  );
}
