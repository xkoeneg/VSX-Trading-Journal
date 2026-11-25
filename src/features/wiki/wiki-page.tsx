import { Download, Library, Plus, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Page } from "@/components/common/page";
import { Pager } from "@/components/common/pager";
import { SectionCard } from "@/components/common/section-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PAGES } from "@/config/pages";
import { ImportConceptsDialog } from "@/features/wiki/import-concepts-dialog";
import { WikiCard } from "@/features/wiki/wiki-card";
import { WikiCategoryTabs } from "@/features/wiki/wiki-category-tabs";
import { WikiDialog } from "@/features/wiki/wiki-dialog";
import { WikiViewDialog } from "@/features/wiki/wiki-view-dialog";
import { WIKI_PAGE_SIZE, categoryTabs, entryCodes, filterWiki, missingConcepts } from "@/lib/wiki";
import { STANDARD_CONCEPTS } from "@/lib/wiki-standard-concepts";
import { useWiki } from "@/providers/use-wiki";
import type { StandardConcept, WikiEntry, WikiInput } from "@/types/wiki";

/**
 * Knowledge Wiki, laid out like Market Notices: the concept library as a gallery of cards (category
 * chips, search, pages), a read view that opens on click, and one dialog for add and edit.
 */
export function WikiPage() {
  const { entries, loading, save, remove, togglePin, importConcepts } = useWiki();
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [checks, setChecks] = useState<Record<string, number[]>>({});
  const [editor, setEditor] = useState<{ entry: WikiEntry | null } | null>(null);
  const [deleting, setDeleting] = useState<WikiEntry | null>(null);
  const [importing, setImporting] = useState(false);

  const codes = useMemo(() => entryCodes(entries), [entries]);
  const tabs = useMemo(() => categoryTabs(entries), [entries]);
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of entries) m.set(e.category, (m.get(e.category) ?? 0) + 1);
    return m;
  }, [entries]);
  const filtered = useMemo(() => filterWiki(entries, category, query), [entries, category, query]);
  const missing = useMemo(() => missingConcepts(entries, STANDARD_CONCEPTS), [entries]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / WIKI_PAGE_SIZE));
  const at = Math.min(page, pageCount);
  const shown = filtered.slice((at - 1) * WIKI_PAGE_SIZE, at * WIKI_PAGE_SIZE);
  useEffect(() => setPage(1), [category, query]);

  const viewing = entries.find((e) => e.id === viewingId) ?? null;
  const clearFilters = () => {
    setCategory("All");
    setQuery("");
  };

  const onSave = (input: WikiInput) => {
    const isNew = !entries.some((e) => e.id === input.id);
    save(input);
    if (isNew) setQuery("");
    if (category !== "All" && category !== input.category) setCategory("All");
  };

  const onImport = (picked: StandardConcept[]) => {
    if (importConcepts(picked).length > 0) clearFilters();
  };

  const toggleRule = (i: number) => {
    if (viewing === null) return;
    setChecks((prev) => {
      const on = prev[viewing.id] ?? [];
      return { ...prev, [viewing.id]: on.includes(i) ? on.filter((x) => x !== i) : [...on, i] };
    });
  };

  const openAdd = () => setEditor({ entry: null });

  return (
    <Page
      title={PAGES.wiki.title}
      subtitle={PAGES.wiki.description}
      actions={
        <>
          {missing.length > 0 && (
            <Button variant="outline" onClick={() => setImporting(true)}>
              <Download className="size-4" />
              Standard concepts
              <span className="num rounded-full bg-chart-3/15 px-1.5 text-[10px] font-semibold text-chart-3">
                {missing.length}
              </span>
            </Button>
          )}
          <Button onClick={openAdd}>
            <Plus className="size-4" />
            Add concept
          </Button>
        </>
      }
    >
      <SectionCard title="Concept library" meta={`${entries.length} saved`}>
        {entries.length === 0 && !loading ? (
          <div className="surface-inset grid justify-items-center gap-3 border-dashed p-10 text-center">
            <span className="grid size-12 place-items-center rounded-xl bg-accent text-accent-foreground">
              <Library className="size-6" />
            </span>
            <p className="font-medium">Build your playbook of concepts</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Save each concept with its diagram and the rules that define it, or start from the
              standard set.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <Button onClick={openAdd}>
                <Plus className="size-4" />
                Add concept
              </Button>
              {missing.length > 0 && (
                <Button variant="outline" className="bg-card" onClick={() => setImporting(true)}>
                  <Download className="size-4" />
                  Standard concepts
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <WikiCategoryTabs
                  tabs={tabs}
                  counts={counts}
                  total={entries.length}
                  value={category}
                  onChange={setCategory}
                />
              </div>
              <div className="relative w-full sm:w-64">
                <Search
                  aria-hidden
                  className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  name="wiki-search"
                  aria-label="Search concepts"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search concepts"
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
              <div className="surface-inset grid place-items-center gap-2 p-10 text-sm text-muted-foreground">
                No concepts match.
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs text-primary hover:underline"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                {shown.map((e) => (
                  <WikiCard
                    key={e.id}
                    entry={e}
                    code={codes.get(e.id)}
                    onOpen={() => setViewingId(e.id)}
                    onEdit={() => setEditor({ entry: e })}
                    onDelete={() => setDeleting(e)}
                    onTogglePin={() => togglePin(e.id)}
                  />
                ))}
              </div>
            )}
            <Pager
              page={at}
              pageSize={WIKI_PAGE_SIZE}
              total={filtered.length}
              onPageChange={setPage}
            />
          </div>
        )}
      </SectionCard>

      <WikiViewDialog
        entry={viewing}
        all={entries}
        code={viewing ? codes.get(viewing.id) : undefined}
        checked={viewing ? (checks[viewing.id] ?? []) : []}
        onToggleRule={toggleRule}
        onResetRules={() => viewing && setChecks((prev) => ({ ...prev, [viewing.id]: [] }))}
        onSelect={setViewingId}
        onOpenChange={(open) => !open && setViewingId(null)}
        onEdit={(entry) => {
          setViewingId(null);
          setEditor({ entry });
        }}
        onDelete={setDeleting}
        onTogglePin={(entry) => togglePin(entry.id)}
      />
      <WikiDialog
        open={editor !== null}
        onOpenChange={(open) => !open && setEditor(null)}
        entry={editor?.entry ?? null}
        category={category !== "All" ? category : undefined}
        entries={entries}
        onSave={onSave}
      />
      <ImportConceptsDialog
        open={importing}
        onOpenChange={setImporting}
        concepts={missing}
        onImport={onImport}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete “${deleting?.title || "this concept"}”?`}
        description="This deletes the concept and its pictures. This can't be undone."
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
