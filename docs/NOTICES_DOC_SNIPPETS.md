# Paste into the docs (then delete this file)

## docs/DESIGN_SYSTEM.md → under "Feature components"

Feature components (`features/notices/`): `NoticesPage` (sessions strip, notice library, economic calendar),
`SessionsCard` (Asia / London / New York in PHT: open dot, "Closes in", progress bar; hours in `lib/market-sessions.ts`),
`NoticeCard` (chart on top, 2px top bar: green = insight, red = trap; edit / delete via `RowActions`; whole card opens it),
`NoticeViewDialog` (built like `StrategyViewDialog`: size xl, Megaphone icon, Edit button + Delete icon in the header, numbered Breakdown list),
`NoticeDialog` + `NoticeForm` (add + edit; Type, Charts, Details, Key takeaway or What happened / Consequence / Prevention,
optional Breakdown), `NoticeImageStrip` (a copy of the playbook's `ImageStrip`: dnd-kit drag reorder, Add pictures + Paste tiles, Ctrl+V, drop files, TradingView link paste, 10 MB limit; also used by the wiki), `NoticePartEditor` (a copy of `StepEditor`), `useUploadedImages` (deletes pictures that never get saved),
`NoticeImage` + `NoticeLightbox` (pictures from the private `notice-images` bucket, same zoom viewer), `NoticeGallery` (a copy of the playbook's `PictureView`: carousel, "See all N" grid, zoom), `EconomicCalendarCard` (VISUAL ONLY: sample rows
from `@/data/mock/economic-events.ts`, nothing is fetched).

## docs/PROGRESS.md → under "Done"

- **Market Notices built** (`features/notices/`, replaces the placeholder). Insights and traps live in one gallery
  (All / Insights / Traps switch, search, 8 per page, 4 across on wide screens with `Pager`), cards use the same 2px-bar look as Trade History, open in a
  read view, add / edit share one dialog. Trap mistakes use the journal's own Mistakes pick-list. Pictures: private bucket
  `notice-images`, uploaded when picked, deleted when unused. Sessions strip is computed locally (no API). Economic calendar is
  visual only with sample data. Data: `market_notices` table, `useNotices`. Run `supabase/market-notices.sql` first.

## docs/PROGRESS.md → under "SQL that must be run"

14. `market-notices.sql` (the notices table and the `notice-images` bucket; the page can't load or save until it is run.)

## Sessions: weekend / holiday rule (fix)

Every session window is one day of the session's own city, so `sessionStatus` judges weekend and holiday on THAT city's calendar (`clockTimeZone`), never on the PHT one: at 3 AM Monday in Manila it is still Sunday in New York and London, so both are "Weekend closed". The countdown is to the close while open, otherwise to the next real opening (`minutesToNextOpen`: skips the city's weekends and public holidays; after Friday's close it points to Monday). `formatLeft` shows days from 24 h ("1d 4h"). A holiday card shows the English holiday name (the local-language name is its tooltip).
