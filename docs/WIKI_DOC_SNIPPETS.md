# Paste into the docs (then delete this file)

## docs/DESIGN_SYSTEM.md → under "Feature components"

Feature components (`features/wiki/`): `WikiPage` (laid out like Market Notices: one `SectionCard` "Concept library", category chips + search on one row, a 1 / 2 / 3 / 4 column gallery, `Pager`, 8 per page, 4 across on wide screens),
`WikiCategoryTabs` (one straight row of chips with colour dot + count, mouse wheel scrolls it sideways),
`WikiCard` (like `NoticeCard`: 16:9 cover = first diagram, or the big catalogue code "PD·01" on a gradient when there is none; category pill on the cover + 2px top bar in the category colour; a small star badge top-right when pinned; pin is a `RowAction` next to edit / delete; title, one-line definition, footer with session, timeframe and criteria count; edit / delete via `RowActions`; the whole card opens it),
`WikiViewDialog` (built like `StrategyViewDialog` / `NoticeViewDialog`: size xl, Library icon, pin star + Edit button + Delete icon in the header; Diagrams, Best conditions tiles, Definition, Entry criteria as a live checklist (`WikiCriteria`, ticks are NOT saved), Context notes, Related concepts (links count from both sides; click one to jump to it)),
`WikiDialog` + `WikiForm` (add + edit), `WikiRelatedPicker` (toggle chips + search), `ImportConceptsDialog` ("Standard concepts": pick which of the ready-made concepts to add; titles already in the library are skipped).
Categories are free text; the built-in four (PD Arrays, Market Structure, Terminology, Execution Models) have fixed colours and codes, any other category gets a stable colour from `categoryColor`.
Amber is `chart-3` (there is no `warning` colour token): use `text-chart-3 / bg-chart-3/15 / border-chart-3/30`.
Wiki pictures reuse `NoticeImage`, `NoticeGallery`, `NoticeImageStrip` (playbook look) and the private `notice-images` bucket. The notice and wiki dialogs follow the playbook's strategy dialog: FormSection blocks, `bg-card` outline "Add …" buttons, plain-text submit labels, `Delete “name”?` confirms.
Categories are free text; the built-in four (PD Arrays, Market Structure, Terminology, Execution Models) have fixed colours and codes, any other category gets a stable colour from `categoryColor`.
Amber is `chart-3` (there is no `warning` colour token): use `text-chart-3 / bg-chart-3/15 / border-chart-3/30`.

## docs/PROGRESS.md → under "Done"

- **Knowledge Wiki built** (`features/wiki/`, replaces the placeholder). Card gallery + read-view modal (same pattern as Notices and the Playbook), search and category chips, pinned-first then A to Z,
  catalogue codes that never shift with filters, diagram carousel with zoom, criteria as a live checklist, related concepts (links count from both sides),
  pin to top, add / edit / delete, "Standard concepts" import with a picker (starter ICT / price action set in `lib/wiki-standard-concepts.ts`).
  AI auto-fill is NOT built yet (later). Data: `wiki_entries` table, `useWiki`.
- Fixed: the session cards used a `warning` colour that doesn't exist; they use `chart-3` now.

## docs/PROGRESS.md → under "SQL that must be run"

15. `wiki-entries.sql` (the wiki table; run `market-notices.sql` first because wiki diagrams live in its `notice-images` bucket.)
