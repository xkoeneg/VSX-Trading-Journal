import { Lightbulb, Plus, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Page } from "@/components/common/page";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Pager } from "@/components/common/pager";
import { SectionCard } from "@/components/common/section-card";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PAGES } from "@/config/pages";
import { EconomicCalendarCard } from "@/features/notices/economic-calendar-card";
import { NoticeCard } from "@/features/notices/notice-card";
import { NoticeDialog } from "@/features/notices/notice-dialog";
import { NoticeViewDialog } from "@/features/notices/notice-view-dialog";
import { SessionsCard } from "@/features/notices/sessions-card";
import { NOTICE_PAGE_SIZE, filterNotices, type NoticeFilter } from "@/lib/notices";
import { useJournalOptions } from "@/providers/use-journal-options";
import { useNotices } from "@/providers/use-notices";
import type { MarketNotice, NoticeType } from "@/types/notices";

/**
 * Market Notices: the sessions strip, the notice library (insights and traps in one gallery with a
 * type switch, search and pages) and the economic calendar (visual only for now).
 */
export function NoticesPage() {
  const { notices, loading, save, remove } = useNotices();
  const mistakes = useJournalOptions("mistake");
  const [filter, setFilter] = useState<NoticeFilter>("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [editor, setEditor] = useState<{ notice: MarketNotice | null; type: NoticeType } | null>(
    null,
  );
  const [deleting, setDeleting] = useState<MarketNotice | null>(null);

  const filtered = useMemo(() => filterNotices(notices, filter, query), [notices, filter, query]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / NOTICE_PAGE_SIZE));
  const at = Math.min(page, pageCount);
  const shown = filtered.slice((at - 1) * NOTICE_PAGE_SIZE, at * NOTICE_PAGE_SIZE);
  useEffect(() => setPage(1), [filter, query]);

  const colors = useMemo(
    () => new Map(mistakes.options.map((o) => [o.value, o.color])),
    [mistakes.options],
  );
  const tagColor = (name: string) => colors.get(name) ?? "red";
  const sessions = useMemo(
    () => [...new Set(notices.flatMap((n) => (n.session ? [n.session] : [])))],
    [notices],
  );
  const viewing = notices.find((n) => n.id === viewingId) ?? null;
  const count = (type: NoticeType) => notices.filter((n) => n.type === type).length;
  const openAdd = (type: NoticeType = filter === "mistake" ? "mistake" : "insight") =>
    setEditor({ notice: null, type });

  return (
    <Page
      title={PAGES.notices.title}
      subtitle={PAGES.notices.description}
      actions={
        <Button onClick={() => openAdd()}>
          <Plus className="size-4" />
          Add notice
        </Button>
      }
    >
      <SessionsCard />

      <SectionCard title="Notice library" meta={`${notices.length} saved`}>
        {notices.length === 0 && !loading ? (
          <button
            type="button"
            onClick={() => openAdd()}
            className="surface-inset grid w-full justify-items-center gap-3 border-dashed p-10 text-center transition-colors hover:border-primary/40"
          >
            <span className="grid size-12 place-items-center rounded-xl bg-accent text-accent-foreground">
              <Lightbulb className="size-6" />
            </span>
            <span className="font-medium">Save your first notice</span>
            <span className="max-w-sm text-sm text-muted-foreground">
              Keep the charts that taught you something, and the traps you want to spot before they
              cost you.
            </span>
          </button>
        ) : (
          <div className="grid gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SegmentedControl<NoticeFilter>
                options={[
                  { value: "all", label: `All ${notices.length}` },
                  { value: "insight", label: `Insights ${count("insight")}` },
                  { value: "mistake", label: `Traps ${count("mistake")}` },
                ]}
                value={filter}
                onChange={setFilter}
              />
              <div className="relative w-full sm:w-64">
                <Search
                  aria-hidden
                  className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  name="notice-search"
                  aria-label="Search notices"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search notices"
                  className="pl-9"
                />
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                {[0, 1, 2].map((n) => (
                  <div key={n} aria-hidden className="surface-inset aspect-[4/3] animate-pulse" />
                ))}
              </div>
            ) : shown.length === 0 ? (
              <div className="surface-inset grid place-items-center p-10 text-sm text-muted-foreground">
                No notices match.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                {shown.map((n) => (
                  <NoticeCard
                    key={n.id}
                    notice={n}
                    tagColor={tagColor}
                    onOpen={() => setViewingId(n.id)}
                    onEdit={() => setEditor({ notice: n, type: n.type })}
                    onDelete={() => setDeleting(n)}
                  />
                ))}
              </div>
            )}
            <Pager
              page={at}
              pageSize={NOTICE_PAGE_SIZE}
              total={filtered.length}
              onPageChange={setPage}
            />
          </div>
        )}
      </SectionCard>

      <EconomicCalendarCard />

      <NoticeViewDialog
        notice={viewing}
        tagColor={tagColor}
        onOpenChange={(open) => !open && setViewingId(null)}
        onEdit={(n) => {
          setViewingId(null);
          setEditor({ notice: n, type: n.type });
        }}
        onDelete={setDeleting}
      />
      <NoticeDialog
        open={editor !== null}
        onOpenChange={(open) => !open && setEditor(null)}
        notice={editor?.notice ?? null}
        newType={editor?.type ?? "insight"}
        knownSessions={sessions}
        onSave={save}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete “${deleting?.title || "this notice"}”?`}
        description="This deletes the notice and its pictures. This can't be undone."
        onConfirm={() => {
          if (deleting) {
            remove(deleting.id);
            setViewingId(null);
          }
          setDeleting(null);
        }}
      />
    </Page>
  );
}
