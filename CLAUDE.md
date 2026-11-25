# CLAUDE.md — rules for working on this project

Read this fully before editing. Goal: every change must look and feel like the existing app.

## Stack

TanStack Start (file routes) · React 19 · TypeScript strict · Tailwind v4 (tokens in `src/styles.css`)
· shadcn/ui (`src/components/ui`) · Recharts · lucide-react · TanStack Query · sonner toasts.
Path alias: `@/` = `src/`. Package manager: npm. Build tooling: plain `vite.config.ts` (no wrapper).

## Folder rules (where things go)

- `src/routes/*` — **thin**: `createFileRoute` + `head: () => pageHead(PAGES.x)` + `component`. No UI here.
- `src/features/<page>/` — all UI for a page. Entry file is `<page>-page.tsx`; sections are sibling
  files (`*-card.tsx`, `*-dialog.tsx`, `*-table.tsx`). Keep files small (< ~150 lines); split when bigger.
- `src/components/common/` — reusable app blocks used by 2+ features. **Check here before creating a new component.**
- `src/components/layout/` — app frame only (shell, sidebar, top bar, error pages).
- `src/components/ui/` — shadcn primitives. Don't hand-edit; add new ones with the shadcn CLI conventions.
- `src/config/` — `site.ts` (brand), `pages.ts` (title/description/icon per page), `navigation.ts` (sidebar).
- `src/data/mock/` + `src/types/` — mock data and shared types. Components import static data ONLY from `@/data/mock`.
- `src/providers/` — app-wide state. `useAccounts()` (accounts list with derived balances, `selectedAccountIds` (the top-bar filter can tick several accounts), `addAccount`, `updateAccount`) owns accounts and
  `useTrades()` (all trades, `addTrade`) owns trades; `useVisibleTrades()` gives the trades the account filter shows.
  Read them from the hooks, never from `data/mock` directly.
- `src/lib/` — pure helpers (`format`, `tone`, `seo`, `utils`). `src/lib/errors/`, `server.ts`, `start.ts`,
  `router.tsx` and `vite.config.ts` are infrastructure — leave alone unless asked.
- Never edit `src/routeTree.gen.ts` (auto-generated).

## Adding a new page (checklist)

1. Add an entry in `src/config/pages.ts` (title, description, icon).
2. Create `src/features/<name>/<name>-page.tsx` exporting `<Name>Page`, wrapped in `<Page title=… subtitle=…>`.
3. Create `src/routes/<name>.tsx` exactly like `src/routes/trades.tsx` (thin route).
4. Add one line to `src/config/navigation.ts`.
5. `npm run check` — a test fails if a nav link has no route or a page is missing from the sidebar.

## Where actions go

- **Top bar** (`components/layout/top-bar.tsx`): only global + frequent actions — account selector, notifications, Import, New trade. Don't add page-specific buttons here.
- **Page header** (`<Page actions={…}>`, top-right of the title): actions for that one page (Select/Export on Trade History, month arrows on Calendar).
- **Card header** (`<SectionCard action={…}>`): actions for that one card (e.g. "Add account" on the Accounts card).
- The **account filter is global** (top-bar selector via `useAccounts()`): never add a per-page "All accounts" filter.
- **Edit / delete on a row or card use `RowActions`** (`EditAction`, `DeleteAction` from `components/common/row-actions`; the row gets `group/actions`): hidden until hover on a mouse, sliding in and shifting the content; always visible on touch. Never hand-build a pencil / trash button for a row.
- **Destructive actions always ask first**: icon button → `ConfirmDialog` (see `RemoveAccountDialog`); never delete on a single click.
- One dialog per action, controlled via `open`/`onOpenChange`, reused from every entry point (see `AccountDialog`: add and edit share it).
- **Every dialog is a `ModalShell`** (`components/common`): `ModalForm` + `ModalActions` for forms, `FormSection` for every group of fields (never numbered) (`OptionalSection` for rarely-used ones; never a hand-made `surface-inset` box in a form), widths `sm` / `md` / `lg` / `xl`. Never hand-build a `DialogContent` or `AlertDialogContent` (eslint blocks `ui/dialog` and `ui/alert-dialog` in `features/` and `routes/`).

## Design rules (non-negotiable)

- **Colors only via tokens**: `bg-card`, `bg-muted`, `text-muted-foreground`, `text-profit`, `text-loss`,
  `bg-profit/10`, `border`, `bg-primary`. Never hex/rgb/hsl, never `text-green-500`/`text-red-500`.
  For profit/loss use `toneText(bool)` / `toneTint(bool)` from `@/lib/tone`.
- **Surfaces**: cards = `SectionCard` (or `glass`); rows/cells inside a card = `surface-inset`.
  Don't invent new card styles.
- **Pages** always render inside `<Page>` (consistent header + `space-y-6`).
- **Numbers**: wrap money/percent/R values in the `num` class (mono, tabular). Format with `formatUsd`,
  `formatPercent`, `formatR` from `@/lib/format` — never hand-roll `toLocaleString`/`toFixed`.
- **Forms**: `FormField` + `Input`/`Select`/`Textarea`/`Switch` from ui; give every control a `name`.
  Settings lines use `SettingRow`. Toggle groups use `SegmentedControl`. Buttons use `Button` variants.
- **Spacing/radius**: gaps `gap-3/4/6`, card padding `p-5`, radius from tokens (`rounded-lg/xl`). Don't add arbitrary values.
- **Both themes**: every new UI must look right in dark AND light. Using tokens guarantees this.
- **Changing the theme from the UI always goes through an animation helper, never a bare `setTheme`**:
  the top-bar button uses `runThemeTransition` (circle growing from the button, `lib/theme-transition.ts`);
  Settings → Appearance uses `runHandThemeTransition` (skeleton hand, `lib/theme-hand-transition.ts`).
  Both respect `prefers-reduced-motion`. Layers that must stay live during a View Transition get their
  own `view-transition-name` and a rule in `components/layout/theme-toggle.css`.
- **Icons**: lucide-react, `size-4` inline, `size-5/6` in tiles.
- **Mobile first**: use responsive prefixes (`sm:`, `md:`, `lg:`); test narrow widths.
- Reuse existing components. If a pattern appears twice, extract it into `components/common/`
  and document it in `docs/DESIGN_SYSTEM.md`.

## Code rules

- TypeScript strict incl. `exactOptionalPropertyTypes`: optional props that may receive `undefined`
  must be typed `prop?: T | undefined`.
- Named exports only (routes export `Route`). Use `cn()` for conditional classes.
- No `localStorage` outside `providers/theme-provider.tsx` (SSR-safe: wrap in try/catch, read in effects).
- Prettier formatting (`npm run format`); finish every task with `npm run check`.

## Data layer (Supabase prep)

Accounts come from `useAccounts()` and trades from `useTrades()` / `useVisibleTrades()`. They live in
Supabase (schema in `supabase/schema.sql`, RLS: each user only sees their own rows): the providers read with
TanStack Query (`src/lib/supabase/query-options.ts`), update the screen first and save in the background
(`useWriter`, writes run in order). Components never touch Supabase: only `src/lib/supabase/*` and the providers
do. The app is behind `<AuthGate>` (login screen); `useUser()` gives the signed-in user. `@/data/mock` only holds
the profile. Chart screenshots live in the private Storage bucket `trade-screenshots` (`supabase/storage.sql`):
`Trade.screenshotUrl` holds the original file's path (uploaded untouched, full quality), a small
`<name>.thumb.jpg` sits next to it for the Cards view, and `<TradeScreenshot>` shows either through a
temporary signed link. Both files are deleted together with their trade/account. Only
`src/lib/supabase/storage.ts` talks to storage, so the bucket can be swapped (e.g. Cloudflare R2) there. Types in `src/types/` are the contract for table columns (optional DB fields are `T | null`;
`src/lib/supabase/mappers.ts` maps camelCase fields to snake_case columns). Derived values (account balance, P&L, % change, drawdown in
`src/lib/account.ts`; win rate, profit factor, equity curve in `src/lib/trades.ts`) are computed, never stored. Never import mock files directly from components.

## Reply format (when asked to change code)

- **Always deliver a ZIP. Never put code in the chat.** Build every changed / new file in the sandbox
  with the project's own folder structure (`src/...`, `docs/...`, `supabase/...`), zip it (for example
  `vsx-changes.zip`) and attach it with the file tool. The owner unzips it over the project root, or
  copies the files in. He does NOT want code blocks in the reply, not even "just this small part".
- Every file in the zip is COMPLETE (no diffs, no "rest unchanged"). Only changed / new files; never
  touch or reformat the others. Keep the zip small: no `node_modules`, no build output, no scratch files.
- In the chat: Taglish, short. What changed in plain words, then three lists: **Replace** these,
  **Add** these, **Delete** these (a zip can't delete, so name the files to remove by hand). Say
  honestly what you could only check in the sandbox (typecheck / vitest) and what needs a look in his
  browser.
- If a task adds a reusable component, token or pattern, update `docs/DESIGN_SYSTEM.md` in the same
  zip; always update `docs/PROGRESS.md`. SQL goes in a file under `supabase/` (tell him to run it in
  the Supabase SQL Editor).
- Only if file creation is truly not available in that chat: say so in ONE line first, then fall back
  to `## <path>` + ONE fenced block with the COMPLETE file, so `npm run context:apply` still works.
- Never return a context bundle (`context/*.md`): it is input only.

## Working style

- Edit only the files needed for the request; don't reformat or refactor unrelated files.
- If a request needs a new shared component or token, add it in the right place and mention it.
