# Modal System: decision, spec and migration plan

Status: **decided, not built yet.** Written so a fresh chat (another account) can continue without the
previous conversation. Read `CLAUDE.md`, `DESIGN_SYSTEM.md` and `PROGRESS.md` first; this file adds to
them, it does not replace them.

---

## 0. How to continue in a new chat

Upload: `docs/` (all four files), and the context bundles that contain dialogs: `accounts.md`
(or `dashboard.md`), `discipline.md`, `playbook.md`, `layout.md`, `theme.md`. The bundles do NOT contain
`src/components/ui/dialog.tsx`, `alert-dialog.tsx` or `src/styles.css` fully: ask the owner to paste
`dialog.tsx` and `alert-dialog.tsx` before Phase 1 (one file per question).

Paste this as the first message:

> Read `docs/MODAL_SYSTEM.md` completely. Goal: make every modal in the app use ONE system (shell,
> sections, footer, confirms), as decided there. Do Phase 1 only (the shared components + migrating the
> Playbook and Discipline dialogs). Do not redesign field layouts of Add Account / Add Trade. Follow
> `CLAUDE.md` (Taglish replies, full files in a zip, say which files to replace / add / delete, update
> `docs/DESIGN_SYSTEM.md` and `docs/PROGRESS.md`). Type-check everything you can; say plainly what you
> could not test.

---

## 1. The problem

The app has three modal "dialects":

1. **Original** (Add Account, Add Trade, Record payout): plain shadcn anatomy. `DialogHeader` with title +
   description, a flat form (`grid gap-4`, fields in `grid-cols-2`), `DialogFooter`. Add Trade adds tabs
   with "how much is filled in" counters.
2. **Review / Playbook / Discipline** (built later): header with a bottom border and a small eyebrow
   caption, numbered inset blocks (`StepBlock`, "01 / 02 / 03"), and the Save / Cancel buttons at the end
   of the scrolling content.
3. A few one-offs (settings, profile, import, delete-trades, image viewers).

They look like different apps. The owner noticed and asked: different designs or one consistent design?

## 2. Decision

**One consistent modal anatomy. Variety lives in the content, never in the frame.**

Premium products (Linear, Stripe, Vercel) all share one dialog skeleton; the "wow" comes from polish
repeated everywhere, not from each modal looking different. The baseline is the **original** dialogs
(Add Account / Add Trade), elevated, not the old-system look.

### The numbered "01 / 02 / 03" motif: decided

- **Keep it, but only for flows filled in top to bottom**: the Review modal, the Rule form and the
  Strategy form. A number promises order; there it is true, and it gives the "trading terminal" feel.
- **Everywhere else use the same section header without a number** (a small accent bar instead): Add
  Account groups, Add Trade tab contents, Settings. A fake order there would be noise.
- **Short forms (about 5 fields or fewer) have no section blocks at all**: flat fields. Pillar, Record
  payout, Edit protocol, Profile.

One component does all three (`FormSection`, below), so this is a prop, not three designs.

## 3. The spec

### 3.1 Anatomy (top to bottom)

```
┌─ 2px tone bar (bg-primary | bg-profit | bg-loss | bg-chart-3) ──────────────┐
│ [icon tile]  Title (text-lg semibold tracking-tight)                    [X] │  header, border-b
│              One-line description (text-sm muted)                           │
├─────────────────────────────────────────────────────────────────────────────┤
│  body: scrolls on its own (min-h-0 flex-1 overflow-y-auto px-5 py-5)        │
│  FormSection / fields                                                       │
├─────────────────────────────────────────────────────────────────────────────┤
│ [start slot: destructive / secondary]            hint   Cancel   [Primary]  │  footer, border-t, sticky
└─────────────────────────────────────────────────────────────────────────────┘
```

- The **footer is always visible** (it is a flex child that never scrolls). Buttons are never at the end
  of the scrolling content.
- **The `<form>` wraps body AND footer** inside the dialog:
  `<form class="flex min-h-0 flex-1 flex-col"> <ModalBody/> <ModalFooter/> </form>`. This keeps Enter-to-submit
  and avoids the `form="id"` attribute trick. The header stays outside the form.
- Primary action on the right, `Cancel` (ghost) to its left. A destructive or secondary action (e.g.
  "Delete account") goes in the footer's **start slot**, never next to Save.
- Optional footer hint, desktop only: `Ctrl ↵ to save` in a small `kbd`. Phase 2, only if cheap.

### 3.2 Sizes (the only widths allowed)

| Size | Class | Use |
| ---- | ----- | --- |
| `sm` | `sm:max-w-md` | confirms, pillar, protocol, record payout |
| `md` | `sm:max-w-lg` | Add / Edit account, rule, settings, profile |
| `lg` | `sm:max-w-2xl` | strategy form, import, Add trade |
| `xl` | `sm:max-w-5xl` | two-pane detail views: Review modal, trade preview |

All: `w-[calc(100%-1.5rem)] max-h-[92dvh] flex flex-col gap-0 overflow-hidden p-0`. On phones the
dialog stays a centered card (no full-screen takeover) except the `xl` two-pane, which stacks and puts the
**review/action pane first** (already done in `ReviewDialog`).

### 3.3 Tone (the colour of the top bar and the header tile)

| Tone | Bar | Tile | When |
| ---- | --- | ---- | ---- |
| `neutral` (default) | `bg-primary` | `border-primary/30 bg-primary/10 text-primary` | add / edit |
| `positive` | `bg-profit` | `border-profit/30 bg-profit/10 text-profit` | a followed / winning / complete context (review of a followed trade) |
| `danger` | `bg-loss` | `border-loss/30 bg-loss/10 text-loss` | delete confirms, broken rule |
| `warning` | `bg-chart-3` | `border-chart-3/30 bg-chart-3/10 text-chart-3` | pending review |

This is the same language as the cards (the 2px top bar of trade and pillar cards), so modals and pages
feel like one app. Tokens only, never hex.

### 3.4 Surface and edge

- Content: `bg-popover border-foreground/15 shadow-2xl` (+ `ring-1 ring-inset ring-foreground/5` for a
  faint inner edge). Radius = the dialog default (`rounded-lg`/`xl`, whichever `ui/dialog.tsx` has).
- **Backdrop**: darker and slightly blurred (`bg-background/70 backdrop-blur-sm`) so the modal separates
  from the glass cards behind it. This is the same "looks blended" problem we fixed on the calendar
  popover, which used a dark halo (`ring-4 ring-background/70`) plus a clear border. For dialogs the
  backdrop does that job.
- **Overlay caveat**: the overlay lives in `components/ui/dialog.tsx` (shadcn primitive, normally not
  edited). Ask the owner for permission to change the overlay classes there, OR add a rule in
  `styles.css` targeting the overlay (check the real attribute, e.g. `[data-slot="dialog-overlay"]`, in
  the pasted file first). Do not guess the selector.
- Motion: keep the shadcn open/close animation; add nothing that ignores `prefers-reduced-motion`.

### 3.5 Header

`ModalHeader` = `AccentTile`-style tile (`size-10 rounded-xl border`, tone colour) with a lucide icon +
title + description. Rules:

- The title is a real `DialogTitle`, the description a real `DialogDescription` (keep `sr-only` only when
  there is nothing useful to say; never remove them: Radix warns).
- No eyebrow caption ("Discipline & Psychology Review" goes away; the context goes into the description,
  e.g. `Main · #12 · Nov 10`).
- Context chips (side pill, outcome pill, account) may sit on the title row, as in the Review modal.

### 3.6 Sections inside forms: `FormSection`

Replaces `StepBlock` (`components/common/step-block.tsx`).

```tsx
<FormSection title="Rule adherence" n="01">   // numbered: ordered flows only
<FormSection title="Account">                 // unnumbered: small primary accent bar instead
```

- Look: `surface-inset grid gap-3 p-4`; title row `text-xs font-semibold tracking-wider uppercase`,
  number (when given) in `num text-primary`, otherwise `h-3 w-0.5 rounded-full bg-primary`.
- Rules above (section 2) say when a form gets blocks, numbers, or nothing.
- Keep `StepBlock` as a thin re-export only if migrating in several steps; delete it at the end
  (users today: `review-view.tsx`, `review-form.tsx`, `rule-form.tsx`, `strategy-form.tsx`).

### 3.7 Controls (so forms feel identical)

- Exclusive small choices (severity, list style, pillar, text size) use `ChoiceButton`
  (`features/playbook/choice-button.tsx`). **Move it to `components/common/`** and use it instead of ad-hoc
  button groups; `SegmentedControl` stays for tabs/ranges in headers and filters.
- Fields: `FormField` + `Input` / `Textarea` / `Select` only. Amounts and ids in `num`.
- Colour picks: `ColorSwatches`; icon picks: `IconGrid` (both in `features/playbook/icon-picker.tsx`,
  move to common if a second feature needs them).

### 3.8 Confirms (one component for all deletes)

Today there are five near-copies: `remove-option-dialog.tsx`, `remove-account-dialog.tsx`,
`remove-payout-dialog.tsx`, `delete-trades-dialog.tsx`, `features/playbook/remove-dialog.tsx`.

Build **`ConfirmDialog`** (`components/common/confirm-dialog.tsx`), built on `AlertDialog`, size `sm`,
tone `danger`: tile with `Trash2` / `TriangleAlert`, title `Delete "{name}"?`, one-line consequence,
optional children (e.g. "this account has 40 trades"), `Cancel` + destructive `Delete`. Then delete the
five copies. Keep each copy's wording and any extra content (counts, "type the name") as children.

### 3.9 Detail (two-pane) dialogs

Review modal and trade preview are `xl`: left = the trade (chart, P&L, time, numbers), right = the
review / info. Header carries symbol + side pill + outcome pill + `Open the full trade`. Footer only when
editing. `TradeDetailSheet` keeps its own layout; only align its header row and edge with the shell.

### 3.10 Not part of this system (leave alone)

Full-screen viewers: `image-viewer.tsx`, `charts-overview.tsx`, `ImageLightbox`. Popovers (calendar day
popup) keep their own spec in `DESIGN_SYSTEM.md`.

---

## 4. Components to build (Phase 1)

One file, all components (no exported constants/helpers, because of the
`react-refresh/only-export-components` lint warning): `src/components/common/modal.tsx`.

```tsx
type ModalSize = "sm" | "md" | "lg" | "xl";
type ModalTone = "neutral" | "positive" | "danger" | "warning";

<Dialog open onOpenChange>
  <ModalFrame size="md" tone="neutral">            // DialogContent with the classes of 3.2 / 3.3 / 3.4
    <ModalHeader icon={Plus} title="Add account" description="…">{/* optional chips on the title row */}</ModalHeader>
    <form onSubmit className="flex min-h-0 flex-1 flex-col">
      <ModalBody> …<FormSection/>… </ModalBody>
      <ModalFooter start={<Button variant="ghost">Delete</Button>} hint="Ctrl ↵ to save">
        <Button variant="ghost">Cancel</Button><Button type="submit">Save</Button>
      </ModalFooter>
    </form>
  </ModalFrame>
</Dialog>
```

Also: `FormSection` (3.6), `ConfirmDialog` (3.8). Move `AccentTile` and `ChoiceButton` to
`components/common/` (they are used by the header tile and by more than one feature). Update imports.

Types: with `exactOptionalPropertyTypes`, optional props are written `?: T | undefined`.

---

## 5. Migration plan

Status key: `[ ]` todo, `[x]` done. Update this table as you go.

### Phase 1: components + the dialogs I built (all in the bundles `playbook.md`, `discipline.md`)

| | File | Size / tone | Sections | Notes |
| - | ---- | ----------- | -------- | ----- |
| [ ] | `components/common/modal.tsx` (new) | | | frame, header, body, footer |
| [ ] | `components/common/form-section.tsx` (new) | | | replaces `step-block.tsx` |
| [ ] | `components/common/confirm-dialog.tsx` (new) | sm / danger | | replaces playbook `remove-dialog.tsx` first |
| [ ] | `features/playbook/rule-dialog.tsx` + `rule-form.tsx` | md / neutral | numbered 01-03 + live preview | footer moves out of the content |
| [ ] | `features/playbook/pillar-dialog.tsx` | sm / neutral | none (flat) | preview tile on top |
| [ ] | `features/playbook/strategy-dialog.tsx` + `strategy-form.tsx` | lg / neutral | numbered 01-03 | nested confirm for steps stays |
| [ ] | `features/playbook/strategy-view-dialog.tsx` | xl / neutral | read view | header actions: move, Edit, Delete |
| [ ] | `features/playbook/protocol-dialog.tsx` | sm / neutral | none | |
| [ ] | `features/discipline/review-dialog.tsx` (+ `review-form`, `review-view`) | xl / tone by rule status | numbered 01-03 | footer only while editing; drop the eyebrow |

### Phase 2: the original dialogs (header + footer + edge only; keep the field layouts)

| | File | Size | Notes |
| - | ---- | ---- | ----- |
| [ ] | `features/accounts/account-dialog.tsx` | md | unnumbered sections (Account / Targets / Rules); footer sticky |
| [ ] | `features/accounts/record-payout-dialog.tsx` | sm | flat |
| [ ] | `features/trades/trade-dialog.tsx` | lg | keep the tabs and the fill counters; tabs sit under the header; **keep fields of hidden tabs mounted** (a test depends on it); sticky footer |
| [ ] | `features/settings/settings-dialog.tsx`, `profile-dialog.tsx` | md | |
| [ ] | `features/trades/import-trades-dialog.tsx` | lg | |
| [ ] | `features/trades/trade-detail-sheet.tsx` | xl | only align header row + edge |

### Phase 3: confirms and clean-up

| | File | Notes |
| - | ---- | ----- |
| [ ] | `common/remove-option-dialog.tsx`, `accounts/remove-account-dialog.tsx`, `accounts/remove-payout-dialog.tsx`, `trades/delete-trades-dialog.tsx`, `playbook/remove-dialog.tsx` | become `ConfirmDialog` usages, then delete the files |
| [ ] | `components/common/step-block.tsx` | delete once `FormSection` is used everywhere |
| [ ] | `docs/DESIGN_SYSTEM.md` | add a "Modals" pattern + component rows; remove `StepBlock` |
| [ ] | `docs/PROGRESS.md` | mark done, delete "Next" item |

Do one phase per delivery (a zip each). After each: run `npm run check` and send the output.

---

## 6. Tests

- Labels and roles must not change: tests find buttons by name (`Save review`, `Add rule`,
  `Edit review`, `Cancel edit`, `Delete`…). Keep the same texts; the shell is structure only.
- Existing tests that touch dialogs: `review-dialog.test.tsx`, `playbook-page.test.tsx`,
  `trade-form-fields.test.tsx`, `trade-detail-sheet.test.tsx`, `rule-log-card.test.tsx`.
- Add: `modal.test.tsx` (title + description are present; footer buttons are inside the form and submit
  with Enter; the start slot renders), `confirm-dialog.test.tsx` (asks first, confirm calls `onConfirm`,
  cancel does not).
- Lessons from this project's test runs:
  - Radix **Popover** needs a `ResizeObserver` stub in jsdom (`beforeAll` in the test). Dialogs do not.
  - TanStack Query updates the screen **asynchronously** after a write: use `await screen.findBy…` or
    `waitFor`, never `getBy…` right after a click.
  - Mock `@/providers/auth-provider` (`useUser`) and the queries module (see `src/test/fake-playbook-db.ts`
    for the pattern); never reach Supabase.

---

## 7. House rules that bit us (do not repeat)

- Theme **tokens only** (`bg-primary`, `text-profit`, `border-loss/30`, `chart-3` for amber). No hex, no
  raw colours. Light and dark must both work.
- shadcn files in `components/ui` are not edited without asking (see the overlay caveat).
- Lint is strict: `react-refresh/only-export-components` (component files export components only),
  `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, `noPropertyAccessFromIndexSignature`
  (use `obj["key"]` on loose records). Prettier width 100.
- A sticky top bar is `h-16` (64px). Anything that floats (popovers) keeps 76px clear at the top
  (`TOP_BAR_CLEARANCE`); dialogs are centered and fine.
- Destructive buttons appear on hover for mouse (`pointer-fine:opacity-0 group-hover:opacity-100`) and are
  always visible on touch (`pointer-coarse:size-9`). Every delete asks first.
- Things that "blend" (popover over a glass card) need an edge, not a new colour: border, halo, shadow.
- Nothing is browser-tested by Claude. Say so, and ask the owner to look at: the header tile, the sticky
  footer on a long form, a phone-sized window, light theme.

## 8. Ask the owner (before or during Phase 1)

1. OK to edit the overlay in `components/ui/dialog.tsx` (or prefer a `styles.css` rule)?
2. Show the `Ctrl ↵ to save` hint, or skip it?
3. Phase 2 touches the first dialogs he built (Add Account / Add Trade). Confirm he is fine with header,
   footer and edge changes (fields stay exactly as they are).

## 9. Definition of done

- [ ] Every dialog listed in section 5 uses `ModalFrame` / `ModalHeader` / `ModalBody` / `ModalFooter`
      (or `ConfirmDialog`), same widths, same tone bar, sticky footer.
- [ ] Numbers only in Review, Rule form, Strategy form; unnumbered `FormSection` elsewhere; flat short forms.
- [ ] The five delete dialogs and `StepBlock` are gone; docs updated.
- [ ] `npm run check` is green; the owner has looked at it in dark and light, desktop and phone.
