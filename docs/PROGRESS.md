# Progress and state (update after each session)

## Done

- **Windows app: the journal window has no Windows title bar** (`src-tauri`, `components/layout/top-bar.tsx`). The main window is frameless (`decorations: false`, `shadow: true` in `tauri.conf.json`) so the app looks like one piece, not a web page under a grey bar. `src-tauri/src/window_frame.js` is added by a small plugin (`window_frame_plugin` in `lib.rs`, `js_init_script`) to every page the journal window shows, the login screen too, and is skipped on `/tray` (that window has its own strip): minimize / maximize-restore / close as 32 px icon buttons at the right end of the top bar's row, after a thin divider, in the same style as the bar's own icon buttons (theme tokens `--muted-foreground`, `--foreground`, `--border`, `--radius`; `top: 16px; right: 20px` = the middle of the 64 px bar, so if the bar's height changes, change it in `window_frame.js`; in a shadow root on <html>, outside the site's React tree so hydration and styles never touch it; close tints `--loss` on hover), and pressing the empty top 40 px of the window, or anywhere on the top bar (`header`), moves the window (double press = maximize / restore); buttons, links, inputs and an open dialog's backdrop (`data-scroll-locked`) are left alone, and anything can opt out with `data-no-window-drag`. The script sets `data-vsx-app` on <html>; `TopBar` uses it (`[html[data-vsx-app]_&]:pr-36`) to keep 144 px free on its right for the buttons, so New trade is the last of the bar's own buttons and the window buttons are the end of the row (the website in a browser is unchanged). Rust: `window_minimize`, `window_toggle_maximize`, `window_is_maximized` (on the window that asks), listed in `build.rs` and allowed in `capabilities/site.json`. Tests: `src/lib/window-frame.test.ts` runs the real script in jsdom (buttons, drag, double press, what it ignores, /tray, no bridge). NOT done / needs a look on the PC: Windows 11's "snap layouts" flyout on hovering the maximize button (only the system's own buttons give it; dragging to the screen edge still snaps); if the site cannot load (offline) the window has no buttons (the script needs the site's permission): Alt+F4 closes it; the real exe was not run here.
- **Windows app (Tauri 2), version 1 - `src-tauri/`.** The app is a window around the live journal site (`build.frontendDist` = the Vercel address, so a deploy updates the app; it needs internet like the site does). Nothing of the website's build changes (`package.json` is untouched on purpose: a new dependency would also need a new `package-lock.json` or Vercel's `npm ci` fails; the Tauri command line is used through `npx`). **Build the installer** (on the PC, needs Rust + Visual Studio Build Tools): `npx @tauri-apps/cli@2 build` from the project root, the installer is `src-tauri/target/release/bundle/nsis/VSX Trading Journal_0.1.0_x64-setup.exe` (per-user install, no admin). **Try it while coding:** `npx @tauri-apps/cli@2 dev` (starts `npm run dev` and opens the app on http://localhost:3000). **What the Rust side does (`src-tauri/src/lib.rs`)**: `open_tray(trade_id)` makes (or brings forward, and sends to the trade) the small chart window `tray`: 360 x 600, no title bar, always on top at first, shows `/tray?trade=…` of the same site; `window_set_pinned`, `window_is_pinned`, `window_close`, `window_drag` act on the window that asks; `fetch_snapshot(url)` downloads a TradingView snapshot picture (only `https://s3.tradingview.com/snapshots/….png`, no redirects, 15 MB at most, `reqwest` with `native-tls` = Windows' own TLS) and returns the raw bytes, so the **Alt+S link** works in the chart window: Paste / Ctrl+V sees the link (`tradingViewLink` in `lib/chart-paste.ts`), the app fetches the picture and it is saved like any other (in a browser it only tries `loadSnapshot`, which the browser may refuse; if the download fails the toast says to use camera → Copy image); **Ctrl+Alt+T** (global, works over TradingView) opens / closes the chart window; closing the journal closes the whole app. **Permissions**: `capabilities/site.json` lets the site `https://vsx-trading-journal.vercel.app/*` (and the local dev server) call only those six commands, listed in `build.rs` (`AppManifest`) and allowed by name; if the site ever moves to another address, change it in `site.json` AND `tauri.conf.json`. **On the website side**: `lib/desktop.ts` `inTauri()` (the window has `isTauri` / `__TAURI_INTERNALS__`), `desktopInvoke()` calls a command, `openTrayWindow()` uses `open_tray` in the app (a browser popup in `npm run dev`); the chart window page draws a thin top strip only inside the app (`TrayTitleBar` in `features/tray/tray-page.tsx`: drag to move, pin on / off, close). Icons in `src-tauri/icons` are a plain placeholder (green V on dark); replace them with `npx @tauri-apps/cli@2 icon your-logo.png` (a 1024 x 1024 PNG). NOT done / needs a look on the PC: the real exe was not run here (Linux sandbox: only `cargo check` of the Rust code and the tests of the website code); the Paste button reads the clipboard with `navigator.clipboard.read()`, which WebView2 may refuse without asking: Ctrl+V always works; rounded corners / transparent window not done (plain rectangle); no code signing, so Windows SmartScreen shows "Windows protected your PC" on the installer (More info → Run anyway); no auto-update yet.
- **Chart window (desktop only), version 1 - the page.** A small window for putting TradingView pictures on a trade without going back to the journal. `features/tray/tray-page.tsx` (route `/tray`, `routes/tray.tsx`): pick a trade (newest first, `#n · SYMBOL · date`), arrows for the previous / next trade, a switch "Only trades without pictures" (the trade being worked on never vanishes from the list), eight timeframe chips with their picture counts, the chips say "Result" instead of "Execution/Result" (too long for a chip), a **Paste to <timeframe>** button (`readClipboard`) and Ctrl+V anywhere in the window; each picture has **Copy to another trade** (pick trade + timeframe; it downloads the file and uploads a real new one, because a trade's files are deleted with the trade) and Remove. It works on SAVED trades only (a trade being logged has no id yet; the Add trade form's pictures are still drafts until Save) and saves at once through the same `useTradeScreenshots().save` the journal uses. Pure logic in `lib/tray.ts` (+ tests). **Desktop only**: `lib/desktop.ts` `isDesktopApp()` is true in the Windows app (Tauri) and in `npm run dev` (so it can be tried in a small browser window); on the website `/tray` sends you home and the button is not drawn. The button (picture-in-picture icon) is in the header of the **Edit trade** dialog (`trade-dialog.tsx`, `actions`); it is NOT on the trade card / detail sheet yet. `components/layout/app-shell.tsx` draws `/tray` bare (no sidebar / top bar) and listens (`features/tray/tray-sync.ts`, BroadcastChannel) so the journal window re-reads the pictures after the chart window saved them (the message is queued behind the save, so it never arrives early). **New route file: run `npm run dev` or `npm run build` once so `routeTree.gen.ts` learns `/tray` before `npm run check`.** NOT done / needs a look: this window is opened with `window.open` for now (a small browser popup, it works in `npm run dev`); version 2 (Tauri, `src-tauri`) opens it as a real always-on-top window with a pin on/off button and a hotkey, and replaces `openTrayWindow` in `lib/desktop.ts`. Only checked with `tsc` (real types, stubbed imports), prettier and the new tests (no browser here).
- **Login background is lighter, so it no longer lags on phones** (`features/auth/login-backdrop.tsx`, written again, same look). The arrow and its tail still climb the curve the same way (10 s run, SMIL), but the heavy parts were replaced: the glow behind the card is no longer a big SVG ellipse redrawn every frame; it is a plain gradient `<div>` whose only change is `opacity` (Web Animations API, same keyframes as before: in when the arrow reaches the light, out after it leaves; sized with `cqw` / `cqh` so it matches the curve's scale), started together with the arrow (and again when the tab comes back) so they stay in step; the arrow lost its `drop-shadow` filter (a soft round gradient behind it gives the glow); the moving arrow + tail live in their own `<svg>` layer, apart from the still curve, so only that small layer is redrawn; the soft light behind the card is a radial gradient instead of a `blur-3xl` circle (a very slightly different falloff). Nothing else changed (grid, curve, ghost cards, vignette, reduced motion = no arrow). Only checked with `tsc` and prettier (no browser here): look at the login on a phone (smoothness, the glow fading in and out with the arrow, the arrow fading at the screen edges) and on desktop, dark.
- **Wiki on phones no longer sticks out sideways** (`features/wiki/wiki-page.tsx`, plus the same one-word fix in `wiki-criteria.tsx`, `import-concepts-dialog.tsx`, `wiki-related-picker.tsx`). The library's block was a bare `grid gap-4`, so the category chip strip (`overflow-x-auto`, one long row) made the column as wide as all the chips together and the whole page was wider than the screen. Now `grid grid-cols-1` (the rule in DESIGN_SYSTEM "Responsive grids"), and the row above the cards has `min-w-0`. Only checked by reading the code (no browser here): open Wiki on a phone and look at the chips, the search box and the cards.
- **Long text in the sidebar status card now moves** (new `components/common/marquee-text.tsx` + `components/layout/sidebar-status.tsx`). The big value ("London + New York") and the small note under it no longer end in "…": when they do not fit, the text slides left to show the rest, waits, and slides back (Web Animations API, about 40 px/s, no CSS keyframes needed; measured with a ResizeObserver so it also reacts when the sidebar width or the text changes). When the text fits nothing moves; with "reduce motion" on it stays still and ends in "…" as before. Reusable for any one-line text that can overflow. Needs a look in the browser.
- **Login screen is always dark** (`features/auth/login-page.tsx` + new `features/auth/use-force-dark.ts`). Whatever theme is saved (light too), `<html>` stays dark while the login screen is up: a layout effect adds the class and a `MutationObserver` puts it back if the theme provider removes it after load. The saved theme is never changed; when the login goes away (signed in) the saved theme is put back. While the viewer preview covers the login the hook is off, so the viewer's own theme button works. Known: a user whose saved theme is light can see a very short light flash on reload before the login turns dark (the head script cannot know the user is signed out). Needs a look in the browser.
- **Viewer banner restyled to match the theme** (`features/viewer/viewer-banner.tsx`, written again, same props). No more amber: a quiet `h-14` strip like the top bar (`border-b`, `bg-background/95`, no blur because of the viewer's scroll-lag fix), a soft green `bg-accent` tile with the eye, "Viewing **Name’s** journal" (muted + foreground; "· read-only" hidden on phones), the role as the shared outline `Badge` pill (`px-2 py-0 text-[10px]`), the same `ThemeToggle` as the top bar (same circle animation) but for the viewer page ONLY: `features/viewer/use-viewer-theme.ts` changes `<html>` while the viewer is open, never calls `setTheme`; the viewer's choice is remembered in this browser under its OWN key (`vsx-theme-viewer`, `readViewerTheme` / `saveViewerTheme` in `providers/theme-provider.tsx`) so it is back the next time the viewer opens, and the journal's saved theme is never written; it puts back the look it found when the viewer closes (the login screen is always dark), so the login screen and the owner's saved theme are untouched; `ThemeToggle` got optional `value` / `onChange` for this (no props = the saved theme, as before), a ghost Refresh icon and an outline Exit preview. Tokens only, dark and light. Needs a look in the browser (phone and desktop, dark and light).
- **Viewer preview shows ONE picture per trade: its Execution/Result chart.** In the viewer's trade preview (centre or side panel) the first Execution/Result screenshot of the trade sits at the top (`features/viewer/viewer-shot.tsx`, new): 16:9 box, click to open the zoom viewer (`ImageViewer`), a pulse while the link loads, \"Couldn't load the picture\" on failure; a trade with no Execution/Result picture shows nothing in the preview. No other timeframe, no notes. Both Investor and Friend see it. It is also the cover of every card in the viewer's Trades list (`ViewerShotImage`, 16:9 with the small preview, the position and outcome pills on top like the journal's card, "No screenshot" when the trade has none); the table has no picture. How it works: `viewer_snapshot` now also returns `shot` for each trade (the path of its first `result` screenshot, by position), `ViewerTrade.shot` + `share-mappers.ts` read it, and `viewerShotUrl` (`share-queries.ts`) asks storage for a 1 hour link. A viewer has no account, so a new storage policy `trade-screenshots: shared viewers` (with the helper `share_shot_ok`) lets the anonymous role read ONLY Execution/Result pictures (and their small previews) of a user whose sharing is on; the app learns a path only after the passcode and master password were accepted, and the paths are random. **Run `supabase/viewer-share.sql` again** (it is the whole file, safe to run again) or no picture will show. Tests: `share-mappers.test.ts` (shot path / null) and `viewer.test.ts` (helper has `shot: null`). The picture box positions its content with `absolute inset-0` inside a `relative aspect-video` box (percent heights collapsed to 0 and hid the picture before); only typecheck-level care in the sandbox for the component; needs a look in the browser: a trade with and without an Execution/Result picture, both roles, the side panel, dark and light, a wrong link (turn sharing off and Refresh).
- **Viewer preview is now its own full-screen page, a read-only copy of the journal's Calendar and Trades pages; the master password can be viewed.** `ViewerAccess` (`features/viewer/viewer-access.tsx`, written again) draws `ViewerPage` into `document.body` with `createPortal`, so it is opaque and nothing of the login card shows through (before, the card's `backdrop-filter` trapped the "fixed" preview inside it). The link goes back inside the login card as `<ViewerAccess />`. `ViewerPage` has the banner (`viewer-banner.tsx`), the owner's header, then the Calendar and the Trades one under the other (no tabs). **Calendar** = `viewer-calendar.tsx` + `viewer-calendar-cells.tsx` + `viewer-stats.tsx` (same header, month arrows, six tiles, grid as `features/calendar`, reusing `MonthNav`). **Trades** = `viewer-trades.tsx` (same tiles, `TradesToolbar` with the new `viewer` prop, cards or table, `Pager`, preview) + `viewer-trade-card.tsx`, `viewer-trades-table.tsx`, `viewer-trade-preview.tsx`. Filter, sort and positions are the journal's own: `lib/viewer.ts` `viewerAsTrade` dresses a viewer trade as a `Trade` (everything hidden is empty; a friend's R stands in for dollars) and `viewerMonthSummary` adds the month tiles. An investor sees dollars + R, a friend sees R only. **Mistakes are no longer sent**: removed from `viewer_snapshot` (`supabase/viewer-share.sql`), `ViewerTrade`, `share-mappers.ts` and the tests; confluences, notes, lessons, emotions, prices, size and screenshots were never sent. The toolbar's confluence / mistake / emotion / tag / charts filters (and a friend's $ limits) are hidden on the viewer page. **Master password** (Profile → Privacy & sharing → Master) can be seen again: `supabase/viewer-share-master-view.sql` keeps a copy only the owner can read (`share_master_get`) next to the hash; saving goes through `share_master_save`. A master password set before this file was run can't be recovered: type it once more and Save. The copy is plain text in the database (owner-only through RLS + `auth.uid()`). NOT done / needs a look in the browser: the preview is not remembered as side / centre; it is unproven on his machine (`npm run check`). **Numbers and dates only** (second pass): the viewer is no longer sent the session, setups or rules either (`viewer_snapshot` returns only id, trade #, symbol, side, open / close time, R, outcome and, for an investor, pnl, risk and account name); `ViewerTrade`, `share-mappers.ts`, the cards, table, preview and the toolbar's viewer mode follow (no setup / session / rules filters). **Scroll lag fixed**: the viewer page's gradient is its own non-scrolling layer (`background-attachment: fixed` on a scrolling box repaints every frame) and `.glass` blur is switched off inside it. Second lag pass: while the preview is open the login screen is hidden (`ViewerAccess` `onViewing` → `login-page.tsx`), so its animated background stops running underneath; the gradient layer is `background-attachment: scroll`.
- **Settings → General → Appearance: theme cards fixed + skeleton-hand animation.** The Dark / Light cards in `features/settings/sections/appearance-section.tsx` are now a proper `radiogroup` (each card `role="radio"` with `aria-checked`, `cursor-pointer`, `touch-manipulation`, focus ring, press feedback) and press the same way the top-bar button does; pressing the theme that is already on does nothing. I could NOT reproduce the "can't press" problem here (no browser, and `ui/dialog.tsx` / `ui/button.tsx` were not in the bundle), so the cause is not confirmed: the new `appearance-section.test.tsx` proves that pressing the cards flips `html.dark` and `aria-checked`, but it can't prove what the real dialog does. If the cards still don't react in the browser, send `ui/dialog.tsx` and say whether the sidebar tabs next to them react (a stuck `pointer-events: none` on `<body>` would stop everything). The change itself now comes with a skeleton hand: `lib/bone-hand.ts` (`buildBoneHand`: inline SVG, colours are `--foreground` / `--background` tokens, soft `--primary` glow, no hex) and `lib/theme-hand-transition.ts` (`runHandThemeTransition`: hand rises 0.56 s, small snap 0.2 s, then the circle from `runThemeTransition` spreads from the middle fingertip, hand stays 0.38 s and sinks 0.48 s; one hand at a time, a later press replaces the pending change; reduced motion = instant). The hand is its own View Transitions layer (`view-transition-name: theme-hand`, rules added to `components/layout/theme-toggle.css`, which `appearance-section.tsx` also imports) so it keeps moving while the page changes. The top-bar button is unchanged (the owner likes it). Tests: `lib/bone-hand.test.ts`, `lib/theme-hand-transition.test.ts`, `features/settings/sections/appearance-section.test.tsx` (typecheck + vitest only, run in a scratch project with the real `theme-provider` and `theme-transition`; the hand's drawing was looked at as a picture). Needs a look in the browser: dark to light and back, the hand's size on a phone, and the timing. Docs: `CLAUDE.md` and `docs/WORKING_WITH_CLAUDE.md` now say replies are ALWAYS a zip, never code in the chat; `scripts/context.mjs` now prints the same rule (ALWAYS a zip, no code in the chat) in every bundle header, so the header no longer contradicts `CLAUDE.md`. `npm run context:apply` (`scripts/apply.mjs`) only reads code-block replies, so it is no longer needed for the normal zip flow.
- **Compact density removed** (Settings → General → Appearance). It was only a switch that did nothing (not connected), and making it real would mean changing the spacing of every page. Removed on purpose; Privacy mode and the theme cards are unchanged. If it ever comes back, do it as one `html.compact` class (like `html.privacy`) and go page by page.
- **Settings → General → Preferences (Timezone) removed**, and `features/settings/sections/profile-section.tsx` deleted. It was a plain text box showing a mock value (`Asia/Shanghai`), saved nowhere and used by nothing; the app's real time zone is fixed in `lib/economic-calendar.ts` (`Asia/Manila`). Bring it back only if the journal goes international (then: a real picker, kept in `user_profile.preferences`, used wherever times are shown).
- **Login screen redone** (`features/auth/login-page.tsx`, the card only; the background `app-backdrop` is unchanged). Same behaviour as before (email + password `signIn` / `signUp`, error text, "check your email" notice), new look: 2px primary bar on top, logo tile, "Continue with Google", an "or" line, Email, Password with a show/hide eye, one primary button, a Sign in / Sign up switch at the bottom (replaces the old segmented control) and a small Cloud synced / Encrypted / Multi-account row. NOT connected yet, they only show a "… is coming soon" note: **Continue with Google**, **Forgot password?** and **Have a viewer passcode?** (the passcodes live in the Profile window's share section). The Google "G" keeps Google's own colours on purpose. Needs a look in the browser: dark and light, a phone width, a wrong password, Sign up.
- **Login background** (`features/auth/login-backdrop.tsx`, used by `login-page.tsx` on top of the old `app-backdrop` gradient): a soft primary glow behind the card, a faint grid that fades toward the edges, one equity-curve line with a light fill, a vignette, and on wide screens (`xl` and up) four dim ghost cards (stat, mini calendar, trade rows, win-rate ring) drawn from plain shapes: no numbers, no images. The one moving thing is a green arrow with a short glowing tail that climbs the curve (10 s a run: 8 s climbing, 2 s resting and fading, then again; SVG `animateMotion`, so no JS timers; not drawn when the device asks for reduced motion). The curve's `<svg>` now uses `preserveAspectRatio="xMidYMid slice"` (no stretching) so the arrow keeps its shape. The curve has small rounded corners so the arrow turns with the line (a sharp corner left the arrow hanging off it), and the tail path does not use `non-scaling-stroke` (that made its dashes ignore `pathLength` and drift away from the arrow). The light behind the card is neutral at rest (`bg-foreground/[0.04]`); a green layer (`CenterGlow`) fades in only while the arrow is inside that light and fades out after it leaves, timed with the arrow (strength: the `0.07` in `CenterGlow`, kept low so the light stays about as bright as the white one, just tinted). Speed and tail length are the `RUN_SECONDS` / `160` numbers in `login-backdrop.tsx`. Only theme tokens (`primary`, `loss`, `border`, `muted`, `card`, `background`), so it follows dark / light. Needs a look in the browser: dark and light, a phone (ghost cards are hidden there), and a very wide screen (check the ghost cards don't touch the card). Easy to tune in that one file: glow strength (`bg-primary/5`, `dark:bg-primary/8`, made softer after the first try), the curve's `d` path, the card positions.
- Login password field: Edge/Windows draws its own show-password eye inside every password input, so the screen showed two. The browser's one is now hidden (`[&::-ms-reveal]:hidden` on the input in `login-page.tsx`); ours stays.
- **Login made calmer (less neon)**, to match the dashboard where green is only an accent: the card's top bar is now a faint neutral hairline, the logo tile is the normal small size with no glow, the "VSX" label is grey, the Sign in button is the normal green with NO glow at rest (the glow only comes on hover: `enabled:hover:glow-profit`), and the background glow, equity curve and ghost cards are neutral (`foreground` tints). Green is left only in the small logo tile, tiny win days in the ghost calendar and the focus rings.
- Settings, from the old journal. **Privacy mode** (General → Appearance) is real: it blurs every `num` figure, hover shows one; kept per browser on purpose, next to the theme (`ThemeProvider`, `html.privacy`, CSS in `styles.css`); it replaces the "Hide P&L" placeholder. **Personal settings now follow the account**: broker time, the symbol list and the calendar source still live in localStorage for speed, but `rememberPreference` (`lib/preferences.ts`) also fires an event and `PreferencesSync` (`providers/preferences-sync.tsx`, mounted in `AppShell`) saves them to `user_profile.preferences` (jsonb; run `supabase/preferences.sql`, also in `schema.sql`). On load what is saved wins and anything only this browser has is sent up. Without the column the read fails and everything stays per browser as before. New **Data Backup** tab (`data-backup-section.tsx`): (1) *Full system backup & restore*: accounts, payouts, trades (the Discipline Tracker has no table of its own: it is worked out from the trades' rules status, emotions, mistakes and review fields, so it is inside), trade picture records, journal options, playbook, Life Discipline, notices, wiki, notebook, the profile and the personal settings. "Include pictures" on = a `.zip` (`backup.json` + `pictures/`, `lib/backup-zip.ts`, needs `fflate`) with the trade screenshots (and previews) and the profile photo; off = a plain `.json`. Pictures of notices, wiki, notebook and strategies are NOT inside yet (their paths are, so they still work in the same journal). A restore checks the file, asks to confirm, downloads a safety copy (data only), uploads the pictures first (a failure there changes nothing), then replaces everything; old picture files are left in storage on purpose. `lib/backup.ts` builds and checks the file, `lib/supabase/backup-queries.ts` reads and replaces the data, `providers/use-backup.ts` is what the screen uses. (2) *Trades only export / import*: `.csv` (Date, Account, Pair, Side, Entry, Exit, Size, Risk, PnL, R:R, Status) and `.json` (whole trades + picture records); trades go to the account with the same name, ones already there are skipped. NOT done: the System Copilot tab (the old journal's AI). Needs a real try in the browser (a backup with and without pictures, a restore on a spare journal, a second browser for the settings sync). Tests: `lib/backup.test.ts`, `lib/backup-zip.test.ts`.
- **Reset journal** (Settings → Data Backup, the last card): `danger-zone-card.tsx` is a red-toned card with the same anatomy as the backup cards (tile, small caps "Danger zone", title, one line) and one outline red *Reset all data* button beside the text (under it on phones); it is last on purpose, far from Export / Import. It opens `reset-journal-dialog.tsx` (a `ModalShell`, red tone, `FormSection`s): a "Will be erased" box with the account and trade counts, and a box to type `DELETE EVERYTHING` (any case; Enter does nothing until it matches; the dialog can't be closed while it works). The screen first downloads a safety backup WITH pictures (`vsx-before-reset-…zip`; erasing also deletes the picture files). If any picture can't be copied into it, nothing is erased. Then `resetJournalData` (`lib/supabase/backup-queries.ts`, run through `useBackup().resetAll` inside `enqueueWrite`) reads the picture paths, empties accounts (trades, payouts and trade picture records go with them), journal options, playbook pillars (rules go with them), strategies, notices, wiki, notebook, and deletes the `life_discipline` and `playbook_settings` rows (no row = the screens show their defaults); the trade and notice picture files are removed last, quietly. It KEEPS the profile (name, photo) and the personal settings. Playbook, wiki and notebook picture files stay in storage (no remove helper for them yet). No SQL to run. Test: `features/settings/reset-journal-dialog.test.tsx`. Needs a real try in the browser, on a spare journal first.
- **Theme toggle** (top bar, left of the bell): `components/layout/theme-toggle.tsx`, a ghost icon button that switches dark / light in one click (Settings → Appearance has the same choice). The sun turns away and the moon turns in (CSS `dark:` variants). The page changes with a circle growing from the button: `lib/theme-transition.ts` (`runThemeTransition`) uses the View Transitions API and animates `::view-transition-new(root)`'s `clip-path` (0.55 s); browsers without it get a 300 ms colour fade (`.theme-fading`), and `prefers-reduced-motion` gets no animation. The CSS for both is `components/layout/theme-toggle.css`, imported by the component. `ThemeProvider.setTheme` now toggles the `dark` class on `<html>` right away (not only in the effect) so the animation takes its "after" picture from a page that has already changed. Tests: `lib/theme-transition.test.ts`, `components/layout/theme-toggle.test.tsx`.
- **Notifications** (top-bar bell + Settings → Notifications): the bell (`features/notifications/notification-bell.tsx`) shows an unread count, a pinned *High impact today* line (count and next red folder with its countdown, from the same calendar and source as the sidebar) and the list; items count as read when the panel closes. Everything is worked out, not stored, by the pure `lib/notifications.ts` (`buildNotifications`, tested): red-folder heads-up before release (`news`), killzone / session heads-up (`sessions`, off by default), daily recap of the trading day (5 AM reset) from the chosen hour, rule breaks of today (`rules === "broken"`; only fresh ones pop up), and account limits at 80% of the daily loss limit or max drawdown. `providers/use-notifications.ts` runs it every 30 s and pops each new alert up once (a toast, or a desktop notification when the tab is hidden and *Desktop alerts* is on and allowed); what was read / shown is kept per browser (`lib/notification-state.ts`, not synced). The settings are one JSON text under `vsx.notifications` in the personal preferences (`lib/notification-settings.ts`, `providers/use-notification-settings.ts`), so they sync with the account and go into backups. Every line of the bell is a link to its page and closes the panel (news and sessions and the *High impact today* line → Market Notices, rule breaks → Discipline, limits → Dashboard, recap → Trade History; `NOTIFICATION_ROUTES` in `notification-item.tsx`). The small unread dot on each line follows the same rule (red for a bad one, green for a normal one; `isBadTone`). The badge is red when the LATEST unread notification is bad (`danger` / `warning`: news, rule break, limit, losing recap) and green when it is normal (`info` / `profit`: session or killzone heads-up, winning recap); "latest" = the one that arrived last (`arrived` times in `lib/notification-state.ts`), the more urgent wins a tie (`badgeTone`). The news part reads BOTH calendar sources (the picked one, and the other while *High impact news* is on) and joins them with `mergeCalendars` (`lib/economic-calendar.ts`: the same release listed twice shows once, the picked source wins; one that only the other source has stays), so a red folder is never missed because the calendar is switched to the other source; the sidebar still follows the picked source only. A limit, rule break or recap that is gone (the trade was deleted or edited) is forgotten (`forgetCleared` in `lib/notification-state.ts`), so when the same thing happens again it is unread and pops up again; news and sessions are never forgotten (they can be missing only while their calendar loads). Limits: alerts only happen while the app is open in a tab (no push / service worker). Needs a real try in the browser.
- Light theme: the page background was almost white, so it blended into the white cards. It is now a light neutral grey (`--background` `oklch(0.925 0.004 250)`; a first try at 0.84 looked heavy and cold) and the cards stay white (`--card` 94%). The cards get their lift from a new soft shadow token, `--card-shadow` (set in `:root`, none in `.dark`), used by the `glass` utility. The sidebar is a slightly lighter grey so the frame reads as one piece with the top bar. Also in `:root`: `--muted-foreground` a bit darker (text on the grey page), `--border` 9% → 10%, softer green / blue glow in `--app-backdrop`. The dark theme looks the same. Needs a look in the browser (all pages, modals and the top bar in light mode); darker page = lower `--background` lightness (0.925 → 0.9).
- Light theme, Notebook and sidebar: the Notebook's four number tiles sat directly on the page but used `surface-inset` (made for inside a card), so on the grey page they looked flat and grey. They are `glass` now, like every other card. The folder chips and the template chips got a border and a card-like fill for the same reason. Sidebar (light): the same white as the cards (`--sidebar` 94% white, it was grey and looked glued to the page) with its own soft side shadow (new token `--sidebar-shadow`, set in `:root`, none in `.dark`, used in `app-sidebar.tsx`), a clearer edge (`--sidebar-border` 11%), a stronger green active pill (`--sidebar-accent`), a weaker green glow at the top (the dark theme keeps its glow), and the number pills use `bg-foreground/10` so they show on the sidebar. The sidebar's status card has its own shadow too (`--sidebar-card-shadow`; its wrapper clipped shadows, so it now has padding and a matching negative margin). Modals: `DialogContent` / `AlertDialogContent` fill with `bg-background`, which is the grey page colour now, so every modal turned grey. `ModalShell` and `ConfirmDialog` now set `bg-popover` (white) in light and keep `bg-background` in dark; the active pill of `SegmentedControl` (30 / 60 / 90, Per row, Long / Short) had the same problem and is white again. Rule to remember: `bg-background` is the page colour, not a "raised white"; use `bg-card` / `bg-popover` for that. NOT checked: the side panel of the previews (`Sheet`, `ui/sheet.tsx`), which was not in the context bundle. Rule to remember: `surface-inset` only inside a card; on the page use `glass`. Needs a look in the browser (Notebook, sidebar, light and dark).
- Profile works now (it was layout only): the Profile window saves the display name, the avatar (six collection avatars) or the user's own photo, and "Hide email". The photo is cut to a 256px square in the browser (`lib/avatar-photo.ts`) and kept in the private `profile-photos` bucket; the old photo is deleted when it is replaced. The sidebar's top button keeps the VSX logo; the saved avatar and name (the placeholder name until one is saved) show in the menu's header, and the email is left out when hidden. `useProfile()` (`providers/use-profile.ts`) reads and writes like the other lists (screen first, save in the background); data layer in `lib/supabase/profile-*.ts`; new table `user_profile` + bucket in `supabase/profile.sql` (also in `schema.sql`). The old Settings > Profile display-name box is gone (it saved nothing): Settings keeps timezone and Hide P&L there, both still not saved. NOT done: the Investor / Friend / Master passcode generators and copy links (buttons only, generate is disabled); any other place that greets the user by name (e.g. the dashboard's "Good afternoon, trader") still has its own text. Run `supabase/profile.sql` first. Needs a look in the browser (upload a photo, switch back to an avatar, reload, collapsed rail).
- Profile menu (sidebar, top): the popup now opens right under the profile button and is as wide as the button (same as the account filter), instead of floating off to the right of the sidebar. Only the collapsed icon rail still opens it to the right (closer, 12px gap). Everything inside shares one left edge and one icon / label column: the header (small logo, name, email) and the three rows have the same side padding, and each icon sits in a 32px slot under the logo so the labels line up under the name. Sign out turns red on hover like the delete buttons. The menu closes before Profile / Settings open, so it no longer stays open behind the window. Needs a look in the browser (expanded, collapsed rail, phone sheet, dark and light).
- Sidebar status card (`components/layout/sidebar-status.tsx`, replaces the mock `StreakCard` that read `profile.streakDays`): one glass card that turns by itself every 6 s through three real slides, with a dot per slide (click a dot to pick one; it pauses while the pointer is on the card). Slides: **Rules streak** (clean days in a row, `dayStreaks(dayStatuses(useVisibleTrades()))`, the same number as the Discipline page), **Market session** (the open session(s) from `lib/market-sessions.ts` with holidays, "Killzone ·" and the time to close, or "Closed" and the next opening) and **High impact today** (USD red-folder count for today in PHT and the next one with its time and countdown, from the calendar source picked in Market Notices, `lib/economic-calendar-source.ts`). Collapsed, it is one tile with the current slide's icon.
- Dashboard: finished (owner is happy with it).
- Accounts: optional daily drawdown, trailing drawdown (futures), payouts/cycles, themed date/time picker.
- Add / Edit Trade modal (4 tabs: Trade · Strategy · Charts · Reflection, tabs stay fixed while the
  fields scroll):
  - Symbol picker with ready-made groups (indices, metals, energies, forex, crypto), add/remove, a
    starred default. Kept in the browser (`localStorage`), not in the database.
  - Setups / Confluences / Mistakes: creatable pick-lists you can colour, drag to reorder and delete
    (with a confirmation). Saved in `journal_options`.
  - Charts: a card per timeframe (Result, Daily, 4H, 1H, 30M, 15M, 5M, 1M). Pictures by Paste button,
    Ctrl+V, drop or file pick; the card's picture area has a fixed size that the pictures divide
    (1 fills it, 2 share it, 3 = one wide + two, 4 = 2×2, …); numbered badges; drag to reorder inside
    a card, drag to another card to COPY; click a picture for the zoomable viewer (wheel zoom toward
    the mouse, drag to pan, double-click, pinch); a note per timeframe behind a note button.
  - TradingView's Alt+S copies a LINK, not a picture: we try to load it but it may not work; the
    sure way is camera icon → Copy image.
- Account selector (top bar): pick one or several accounts; each ticked one shows a glowing green dot
  (`GlowDot`) instead of a check mark. "All accounts" alone has the dot while every account is shown.
- MetaTrader import (top-bar Import): same behaviour as the old journal. Report times are the
  BROKER'S server clock, so they are converted to the real moment (default GMT+3: a 16:31 report
  time shows as 9:31 PM in the Philippines). "Broker server time" is picked in the dialog and
  remembered in the browser (`vsx.broker-time`); it also has an "auto" option (GMT+2 in winter,
  GMT+3 during US summer time). Close time, stop loss and take profit are imported too. Trades are
  recognised by the MT ticket kept in their notes, so importing the same report again never
  duplicates: it CORRECTS the time (and fills a missing stop / target / close time) of trades that
  were imported before, and never touches what you typed. The preview shows the file's date range
  (in AM / PM) so a wrong clock is easy to spot.
- Times of day are shown in 12-hour AM / PM everywhere (`formatTradeClock`, `formatTradeTime` in
  `lib/format.ts`), never military time. Stop loss / take profit distances in the trade preview are
  whole points, rounded (2.88 → 3).
- The "MT ticket …" text is never shown: not in the trade preview's Notes box and not in the edit
  form's Notes field (`userNotes` in `lib/mt-import.ts`). It stays saved at the start of an imported
  trade's notes because re-import uses it to avoid duplicates and to fix times; saving the edit form
  puts it back (`keepTicket`). The notes only appear once the user writes something.
- Performance calendar, phones only (< 640px): tapping a day (or week) cell with trades opens a small
  window with the full P&L and trade count, because the short amount ("+$1.2K") can hide digits.
  Bigger screens are unchanged.
- Trade history has a small sort control beside the search: Newest first (default) / Oldest first, by
  open time (`sortTrades` in `lib/trade-order.ts`). It is not a filter, so "Clear" doesn't reset it,
  and it applies before paging, to cards, table and CSV export.
- Discipline Tracker (`features/discipline/`, logic in `lib/discipline.ts`): follows the account
  filter. A trade is PENDING until it has a rules status AND at least one emotion (mistakes are
  optional and do not count), so every trade without emotions, old, new or imported, waits in
  Pending Review. The Review modal ("Discipline & Psychology Review": 01 rule followed/broken,
  02 emotions (required to save) + mistakes from the user's own pick-lists, 03 evaluation summary,
  saved as the trade's lessons) moves it to the Rule Adherence Log. Page, top to bottom:
  Adherence card (follow rate as the big number + followed, broken, avg loss of broken trades;
  reviewed trades only) · Streak Progress (a full-width thin strip) · Discipline Calendar (wide,
  two thirds) with Pending Review beside it (one third: a big "Review N pending trades" button that
  starts with the first; each trade has its own Review button and a small eye button that opens the
  same trade preview as Trade History, with its Edit / Delete; on phones and tablets the card is
  full width and the trades sit two across) · Psychology & Behavioral Analytics (ONE range for the
  whole card: current followed-trades streak, top emotions, top mistakes) · Rule Adherence Log
  (Followed / Broken tabs; a row re-opens its review). Streak Progress is a STRICT streak toward a
  goal of 30 / 60 / 90 days: one box per goal day, green for each day of the CURRENT streak, so one
  broken trade empties the boxes (the best streak, total clean days and tier sit in the same line
  as the numbers). The boxes are one thin row on wide screens (60 from `lg`, 90 from `xl`; 90 is two
  rows of 45 on tablets) and wrap 30 per row on phones, so the card stays low whatever the goal. A
  day is clean only when every trade of it is reviewed and followed; a day
  with an unreviewed trade neither adds nor breaks. Tiers by total clean days: Bronze 7, Silver 14,
  Gold 30, Platinum 60, Diamond 90. The Discipline Calendar shows each day (green all followed,
  red a rule broken, amber pending). Emotions are a new pick-list kind (`emotion`);
  `Trade.emotions` / `Trade.reviewedAt` are new fields (reviewedAt is only the time the review
  was saved, it does not decide pending); editing a trade keeps them.
- Discipline Calendar polish: the month now fills the whole card (no more `max-w-md` strip); day boxes
  have a minimum height and share leftover height instead of being square, and the legend has its own
  gap so it no longer touches the last row of days.
- Pending Review empty state: when nothing is pending it shows `AllClear` (floating shield, pulsing ring,
  twinkling sparks) instead of a plain line. The motion comes from `animate-float` / `animate-twinkle` in
  `styles.css` and stops with the device's reduced-motion setting.
- Psychology card polish: the "Current discipline streak" banner is now a calm `surface-inset` (amber
  stays only on the flame icon, the number is green while the streak is above 0), because amber means
  Pending everywhere else on this page. In Top Emotions / Top Mistakes the chips sit in one column, so
  every bar starts at the same place whatever the name's length.
- Rule Adherence Log is now paged: 10 trades per page with a `Pager` under the list (hidden when everything
  fits), back to page 1 when the Followed / Broken tab changes. It used to be one long list inside a
  `max-h-96` scroll box, whose scrollbar is hidden app-wide, so it was easy to miss that more trades were
  below. Pending Review keeps its scroll list on purpose: it is a to-do list that empties out.
- Pending Review list now fills the card down to the bottom on desktop (it scrolls inside) instead of stopping
  at `max-h-96` and leaving a gap under it. It is absolutely positioned inside a `flex-1` box, so a long
  list can never make the row taller than the Discipline Calendar. Phones and tablets keep the max height.
- Pending Review and Rule Adherence Log are now in trade-number order: trades opened at the same time
  (times are often saved to the minute) used to come in the database's order, so #8 could sit above #9. The
  sort in `lib/discipline.ts` is newest first, then higher trade # first.
- Discipline Calendar day popup: a coloured day (green / red / amber) is now clickable and opens a small
  popover with the day's date, a pill (100% followed / N rules broken / N pending), the day's total result and
  every trade of that day, oldest first, each with its own state dot, account and result. Days without
  trades stay plain boxes. New `day-trades.tsx`; the page passes `accountName` to the calendar.
- Day popup made easier to see: it was almost the same colour as the card behind it. It now has a lighter
  surface (the popover colour mixed 7% toward the text colour, so it works in dark and light), a clearer
  border and a deeper shadow.
- Day popup arrow: a small triangle now points from the popup at the day that opened it, on whichever side the
  popup opens. New reusable `components/common/popover-arrow.tsx` (Radix arrow, same edge as the border). The
  popup's raised colour is one custom property, `--raised`, shared by the popup and its arrow.
- Day popup and scrolling: the popup no longer slides over the sticky top bar (it keeps 76px clear at the top,
  `TOP_BAR_CLEARANCE` in the calendar card, which must follow the top bar's `h-16`), and it is hidden while its
  day is out of view (scrolled under the top bar or off the screen) and comes back when the day does.
- Review modal redesigned (two panes): the trade on the left (main chart + other timeframes, P&L, start/end and
  duration, entry/exit/stop/target tiles) and the review on the right as blocks 01 Rule adherence (a big
  followed / broken banner and when it was reviewed), 02 Emotions & mistakes (coloured chips, "No mistakes
  logged" when clean), 03 Performance evaluation. Clicking a trade in the Rule Adherence Log now opens this read
  view; "Edit review" turns the blocks into the editor in place (Cancel edit / Save review), and a pending trade
  opens straight in the editor, so nothing was removed. "Open the full trade" jumps to the Trade History preview.
  Split into `review-dialog`, `review-snapshot`, `review-view`, `review-form`, `review-step`; the dialog re-reads
  the trade from the journal so a saved edit shows at once. New `review-dialog.test.tsx`.
- Day popup trades are clickable: a trade in the Discipline Calendar's day popup closes the popup and opens
  its review in the same modal as the Rule Adherence Log (read view for a reviewed trade, the editor for a
  pending one). The calendar takes `onOpenTrade`; the page passes `openReview`.
- Day popup trade rows have a clearer hover: the row gets a primary-tinted fill and border and a small arrow
  fades in at its end (same look on keyboard focus), instead of the faint grey fill.
- Day popup colour: back to the theme's own popover colour (the lighter mixed surface looked off). It is kept
  apart from the card behind it by a clear edge, a 4px halo in the page background colour (`ring-background/70`)
  and a deep shadow, so it matches the theme without looking blended in. The arrow follows the popover colour.
- Calendar rings no longer clash with the day colours: the open (selected) day gets a ring in its own colour
  (green / red / amber) instead of always green, and today's marker is a neutral ring instead of green, so it
  can't be read as "100% followed".
- Trade History: the trade detail sheet shows Trade #, risk, stop, target, close time, coloured
  setups/confluences/mistakes, chart notes, mistakes analysis, lessons and notes; search covers all
  of them; trade cards colour the setups.
- Rules Playbook page built (it was a placeholder). Rules are filed under pillars; each rule has a severity
  (Critical / Important / Guideline), a lesson learned, an optional category, an icon or emoji and a colour, a list style
  (dot / numbered / icon) and a text size; pillars have a name, colour and icon; dividers split a pillar into labelled
  sections. Add / edit / delete everywhere on the page (deletes ask first; deleting a pillar deletes its rules), a "Per row"
  layout choice (1-3, saved), and an empty state with "Start with 3 pillars". Saves in the background like the journal's
  pick-lists (`providers/use-playbook.ts`); data layer in `lib/supabase/playbook-*.ts`; new tables in
  `supabase/playbook.sql`. The numbered-block look moved to `components/common/form-section.tsx` (`FormSection`, was `StepBlock`) because the
  review modal and the rule form both use it (`review-step.tsx` is gone).
- Rules Playbook, the rest of it: **Strategy Models** (scrolling row of strategies with a cover picture; add, edit,
  delete with a confirm; a read view with the example pictures and numbered entry steps, each step with its own
  pictures; reorder by drag or arrows), the **Daily Creed** (quote of the day with key words highlighted, shuffle, own
  quotes you can add / edit / delete) and the **Pre-session protocol** (tick list with progress, resets by itself every
  day, Reset button, editable items, "Use the basics" to start). Page order: strategies + creed, protocol, rules.
  Pictures are private files in the `playbook-images` bucket. NOT carried over from the old system: the per-rule
  "violation count" (trades here only say followed / broken, they are not linked to a single rule). The old strategy
  modals were not available, so the strategy fields (name, summary, example pictures, steps with notes and pictures) are
  a best match of the old features, not a copy.
- **All modals unified** (Phase 1 of the modal plan, done in one go): new `components/common/` pieces `ModalShell`
  (+ `ModalHeader`, `ModalBody`, `ModalFooter`, `ModalForm`, `ModalActions`), `FormSection` (replaces `StepBlock`,
  never numbered), `ConfirmDialog` and `ViewerShell`. Every dialog now has the same
  header (tone bar + icon tile + title + description + ✕), a body that scrolls on its own and a footer inside the
  form: Add / Edit account, Record payout, Add / Edit trade, Import trades, Review, Rule, Pillar, Protocol, Strategy
  (edit + read view), Settings, Profile and the trade preview (centre and side panel). All seven delete questions
  (account, payout, trades, pick-list choice, playbook items) use the one `ConfirmDialog`; the three picture viewers
  use `ViewerShell`. Widths are now `sm` / `md` / `lg` / `xl`. Props of every dialog stayed the same, so no page
  changed. Descriptions that used to be hidden (screen readers only) are now one visible line under the title.
- Strategy pictures now add like the trade's Charts tab: `ImageStrip` got a Paste button (also a TradingView link),
  Ctrl+V after clicking the strip, dropping files on it. The tiles look and drag like the trade's `ChartThumb` (number badge, round ✕, no arrows, drag with dnd-kit) and a click opens the trade's `ImageViewer` with the zoom (`ImageLightbox` is now a thin wrapper of it, also in the strategy read view). Upload still happens
  when a picture is picked (not on Save), and the unsaved ones are still deleted. Not done: dragging a picture to
  another step. Test: `image-strip.test.tsx`; needs a real-browser check of the Paste button (clipboard permission).
- Strategy read view now matches the trade preview: the pictures sit in a `PictureCarousel` (arrows on hover, dots,
  click for the zoom viewer) for "Examples" and for each step; the thumbnail row (whose green ring was cut off) is gone.
  The word "A+" is removed everywhere (it is just "Examples" now).
- Sections made consistent: new `OptionalSection` (the folded "(optional)" row, shared by the trade form and the
  account form), `FormSection` got `aside` / `htmlFor`. The trade form's tabs, the Reflection tab, the Strategy tab's
  pick-lists, "Rules adherence" and the Import dialog's switch are now `FormSection`s (they were five hand-made boxes
  with different padding and title styles). `eslint.config.js` now blocks `ui/dialog` and `ui/alert-dialog` imports in
  `features/` and `routes/`, so a new page has to use `ModalShell` / `ConfirmDialog` / `ViewerShell`.
- `FormSection` lost its number: the "01 / 02 / 03" on the Review, Rule and Strategy forms (and the Review read view) is gone, and the `n` prop with it, so no form can bring numbering back.
- Review dialog evened out: Cancel / Save review now sit in one footer across both panes (it used to sit under the right
  pane only). One form wraps both panes and the footer; the answers live in `useReviewDraft` and `ReviewFields` is just
  the three blocks. Both panes start with the same heading row ("Trade" + Open the full trade, "Psychology review" + Edit
  review). `ModalFooter` lost its `sticky` option, which nothing uses anymore.
- Review dialog no longer scrolls on a normal screen: the trade pane shows its numbers four to a row (`StatTiles`
  got a `className`), the chart (`HeroChart fill`) takes the height that is left, and the notes box grows to the
  bottom of the right pane (`FormSection className`), so both panes end on the same line. It only scrolls on a short
  screen. Needs a look in the browser at a few window heights.
- Big money fits now: `StatCard` no longer cuts a long number with "…"; the number shrinks to the card's width (container
  query units, `100cqw`, never above the normal size nor below 0.875rem), so "+$1,107,142.00" shows in full on the
  Calendar, Dashboard and Trade History cards. The calendar's day and week cells do the same (down to 0.625rem).
  Not testable in jsdom (it ignores `cqw`): check in the browser with a seven-figure month.
- Edit / delete now behave the same everywhere (the accounts page's slide-in): new `components/common/row-actions.tsx`
  (`RowActions`, `EditAction`, `DeleteAction`, `RowAction`). Moved to it: account rows and detail, payout history,
  pillar header, rule rows, dividers, protocol items and pick-list options. Before, the playbook only faded the buttons
  (the space stayed reserved), payouts / protocol items always showed a trash can. The pillar's buttons now react to
  hovering its header, not the whole card. Left as they were on purpose: modal headers, Creed card, Protocol card Edit,
  strategy-form steps, picture ✕. Needs a look in the browser (hover, keyboard Tab, and a touch device).
- Trade look everywhere: the strategy, notice and concept views now use the same header buttons as the trade
  preview (icon-only pencil and trash, tooltips, red on hover) through the new `components/common/header-actions.tsx`
  (`HeaderAction`, `HeaderEdit`, `HeaderDelete`); the text "Edit" button is gone. Strategy and notice cards (and wiki cards without the dark fade) show the
  same empty cover as a trade card ("No screenshot"); no dark fade or blurred pills on covers (pills = the trade card's: tinted type pill, bordered `bg-card` badge). The wiki card keeps its big
  catalogue code on purpose. Needs a look in the browser.
- Strategy order is by drag only: the move earlier / later arrows in the strategy view are gone (the card drag is
  unchanged).
- One card hover: new `components/common/card-hover.ts` (`CARD_HOVER`) on the trade, strategy, notice and concept cards; the picture
  zoom on hover is gone. Needs a look in the browser.
- All Trades has many more filters: rules (followed / broken / not marked, in the first row), symbol, confluence, mistake (or "No mistakes"),
  emotion, tag, weekday, with / without chart pictures, and min / max P&L and R. They sit in a second row that opens with
  "More filters" (it starts open when one is on; below `lg` the "Filters" button shows all). The logic is in
  `lib/trades.ts` (`filterTrades(trades, filters, withScreenshots?)`); tests in `lib/trade-filters-more.test.ts`.
  Still no per-page account filter (the top-bar one stays the only one). Needs a look in the browser.
- Strategy cards: the drop target is marked with a `border-primary` instead of a ring. The row scrolls (`overflow-x-auto`), so
  it clipped the ring on its top and sides and the green outline looked cut off.
- Empty previews look like the trade preview's: new `components/common/empty-picture.tsx` (`EmptyPicture`) replaces the dashed
  "No … pictures yet" boxes in the strategy, notice and concept views.
- One picture background: the trade preview's pictures sat on an extra `bg-black/20` (and the strategy / notice galleries on solid
  black), so they looked much darker than the rest. All picture areas are a plain `surface-inset` now (trade preview,
  strategy / notice / concept galleries, `EmptyPicture`). The picture itself keeps its own letterbox.
- Side panel for every preview: new `components/common/preview-shell.tsx` (`PreviewShell`). The strategy, notice and concept views use it
  with `usePreviewMode`, the same remembered choice as the trade preview (centre or side panel, switch button first in the header).
  The trade preview keeps its own frame for now. Needs a look in the browser (the galleries in the narrow panel).
- Review dialog: the read view is now the same size as the editor (both panes share `PANES_HEIGHT`, 40rem from `lg`), so the
  chart is not squeezed and nothing jumps when Edit review opens; the evaluation box fills the rest of the right pane.
- Economic calendar (Market Notices) now works like the old journal's, and is real data: **Myfxbook** (its RSS feed) and **Forex Factory**
  (its weekly JSON feed) are switched in the card's header (remembered). Neither allows the browser to ask directly, so both go
  through ONE Supabase Edge Function, `supabase/functions/economic-calendar` (`?source=myfxbook|forexfactory`, 5 minute memory, last
  good copy on failure). Deploy it once: `supabase functions deploy economic-calendar`; the app calls it with the anon key it already
  has (no new env vars). The card has the old one's columns: time (PHT), time left (amber under an hour), event, impact, previous,
  forecast, actual (green / red arrow against the forecast), market effect (only for USD; unemployment and jobless claims are read
  the other way round), day arrows + Today, USD / all currencies, high impact / all, refresh, auto refresh every 5 minutes. Events
  with an actual are saved per user in the Supabase table `economic_events` (45 days; migration `supabase/migrations/20261124000000_economic_events.sql`, RLS own rows only; the old browser copy is moved there once) so past days stay readable on any device. Parsing is in `lib/economic-calendar.ts` (ported
  from the old journal), the saved days in `lib/economic-calendar-cache.ts`, tests in `lib/economic-calendar.test.ts`. The sample
  data in `data/mock/economic-events.ts` is no longer used. Needs the function deployed, then a look in the browser.
- A shrunk number no longer moves the card: the number sits in a row of a fixed height (28px, 32px from md), so the hint
  under it ("November 2026") stays on the same line as in the other cards. Same for the calendar's day / week amounts.
- Strategy read view: each step's pictures (and the Examples) got a small "See all N" button that shows every picture at
  once in a numbered grid (#1, #2, #3), and "One at a time" goes back to the carousel (`PictureView`). The carousel stays
  the default. Needs a look in the browser.
- Strategies have notes for their examples (`exampleNotes`, column `example_notes`): a text box under the example pictures in
  the form and a paragraph under them in the read view, separate from the summary (which stays the short highlight under
  the title). Run `supabase/strategy-example-notes.sql` first (also added to `schema.sql`).
- **Life Discipline Hub built** (`features/life/`, replaces the placeholder). One challenge per user, checked off every day:
  banner (title, motto, Day X / N, days left), six numbers (today, completed, failed, re-check tokens, streak, score),
  today's checklist (daily categories + the weekday's specifics, "Complete all"), a tile per day coloured by result, a
  Day Details dialog (checklist, reason, re-check token and undo; a failed day can be corrected but NEVER turned green by
  editing: only a token saves it), and a Configure / Edit dialog (presets: load built-in or saved, save, manage;
  duration, tokens, daily categories with icon + colour, weekly items by weekday; RESET typed before a new challenge
  replaces a running one; Reset challenge). Data: new `life_discipline` table (one row per user, jsonb columns), mapper,
  queries, `useLife` hook, `fake-life-db` for tests. Logic is pure and tested: `lib/life.ts`, `life-actions.ts`,
  `life-presets.ts`. Decisions: (1) items remember the day they were added (`since`), so adding a routine later never
  turns finished days red; (2) the streak counts a completed today (the old app showed 0 then); (3) a weekly item with no
  day selected never shows (the old hint said it applied daily); (4) the four built-in presets are my own starters
  because the old constants file was not included; (5) icons and colours reuse the playbook's picker, so `AccentTile`,
  `IconPicker` and `playbook-icons` moved to `components/common/`; (6) `ConfirmDialog` got an `icon` prop (the reset).
  Needs a look in the browser; run `supabase/life-discipline.sql` first.
- Life setup form: each category (and each weekly item) is its own bordered card with a stripe on the left in its colour
  (`RoutineBlock`) instead of thin dividers, so a long list reads as separate groups.
- Life setup: weekly routines were never required (one daily item is enough), but the message ("Add at least one routine
  item") did not say so. Now the message names the category that is empty ("Add at least one item to “Body”."). An item
  typed into "Add item…" is added only with + or Enter (the owner chose not to auto-add on leaving the box). Weekly
  routines can be added later in Edit challenge (from today); the length and tokens stay locked there.
- Daily Creed card: the quote stays in the middle of the free space and its tag ("POSITION SIZE") now sits at the bottom of
  the card, so there is no big empty gap under it.

- Viewer passcodes work now (Investor / Friend + one Master password). **Profile → Privacy & sharing** (`features/settings/share-section.tsx`,
  `useShare()` in `providers/use-share.ts`): the Investor and Friend buttons show the passcode (8 letters / digits, no 0 O 1 I) with Copy, Make a new one
  (asks first: the old one stops working) and Turn off (asks first); the passcodes are made by the database. Master shows a password box + Save
  (min 6 characters; stored hashed, never shown again; Enter saves it, not the profile). These save at once, not with the profile's Save button.
  A viewer has NO account: on the login screen `ViewerAccess` (`features/viewer/viewer-access.tsx`) is the "Have a viewer passcode?" link + the
  passcode window (`ViewerPasscodeDialog`, a `ModalShell`) and, after the right passcode + master password, a full-screen read-only preview on top of
  the login page (`ViewerPage`). The preview: amber banner (whose journal, Investor / Friend view, Refresh, Exit Preview), header, **Performance
  Calendar** (Sunday first, Week column, tinted profit / loss days; a day with trades is a button that filters the list below), a summary (Net R, Win
  rate ring, W / L / BE, Profit factor, Total trades; "Month" follows the calendar, or "All time") and **Trade History** (newest first, All / Wins /
  Losses, 12 at a time). **Investor** sees dollars + R + risk + account name; **Friend** sees R only (and Win / Loss when a trade has no risk).
  Both see the short preview of a trade: symbol, side, time, session, setups, mistakes and rules followed / broken. Nobody gets confluences, notes,
  lessons, emotions or screenshots: the database never sends them (`supabase/viewer-share.sql`: table `share_settings` with RLS and no policy, the
  functions `share_get` / `share_regenerate` / `share_revoke` / `share_set_master` for the owner and `viewer_snapshot(code, password)` for the viewer;
  a wrong code or password both answer null after a 1.2 s pause). The owner's photo shows too (a storage policy lets viewers read it only while sharing
  is on). Pure helpers + tests: `lib/viewer.ts`, `lib/viewer.test.ts`, `lib/supabase/share-mappers.test.ts`. What the viewer typed stays in memory only:
  Exit or reload asks again. NOT done: the link on the login screen is not wired until `login-page.tsx` swaps its "Have a viewer passcode?" button for
  `<ViewerAccess />`; no copy-link (there is no URL, only passcode + password). Run `supabase/viewer-share.sql` first. Needs a look in the browser:
  generate / copy / new / turn off, set the master password, open the preview with each passcode (dark, light, phone width), a wrong password,
  Refresh, and check a friend never sees a dollar sign.

## SQL that must be run (Supabase SQL Editor, in this order; each is safe to run again)

`supabase/schema.sql` is the full picture for a NEW project only. For an existing project run the
small files that haven't been run yet:

1. `payouts.sql`
2. `daily-drawdown.sql`
3. `trade-journal.sql`
4. `trade-screenshots.sql`
5. `trailing-drawdown.sql`
6. `journal-option-style.sql`
7. `chart-notes.sql`
8. `screenshot-order.sql`
9. `discipline-review.sql` (adds emotions + reviewed_at; run it BEFORE using the new Discipline
   Tracker, otherwise saving a trade fails.)
10. `playbook.sql` (adds the Rules Playbook tables; run it BEFORE opening the Rules Playbook page, otherwise the page says it
    couldn't load your playbook.)
11. `playbook-strategies.sql` (strategy models, creed, pre-session protocol and the `playbook-images` picture bucket; run it after
    `playbook.sql`, before using those sections.)
12. `strategy-example-notes.sql` (adds the notes under a strategy's example pictures; run it BEFORE saving a strategy with the new
    build, otherwise saving a strategy fails: the app now sends the `example_notes` column.)
13. `life-discipline.sql` (the Life Discipline Hub's one row per user: setup, start date, logs, presets; the page can't
    save anything until it is run.)
14. `profile.sql` (the profile row and the private `profile-photos` bucket: saving the name, avatar or photo says "Couldn't save your profile" until it is run.)
15. `viewer-share.sql` (viewer passcodes + master password and the read-only preview's door; run it AFTER `profile.sql`. Until it is run, Profile →
    Privacy & sharing says sharing isn't ready.) Run it again after this session: it no longer sends mistakes.
16. `viewer-share-master-view.sql` (lets the owner view the master password; run it AFTER `viewer-share.sql`. Until it is run, the Master box can't show it.)
    (Ask the owner which ones he has already run.)

## Next

- Look at every modal in the browser once (phone and desktop, dark and light): the unified frame is only
  typecheck + vitest tested. Anything that looks off goes into `ModalShell`, not into the one dialog.
- Trade History page polish: coloured setups in the table, a rules filter (followed / broken / not
  reviewed), number badges on the gallery pictures, anything else the owner asks.
- Optional later: slide-out chart panel (desktop) / full-screen sheet (mobile).

- Viewer preview ideas (only if the owner asks): a per-account filter for the investor, an equity curve under the calendar, a "last opened" note
  for each passcode.

## Known notes

- Everything in the sandbox is typecheck + vitest only; nothing is browser-tested by Claude.
- Drag & drop (reorder, copy to another timeframe) and the clipboard Paste button need a real browser
  test by the owner.
- MT import: the broker offset is a plain number of hours with no per-date history. A broker that
  changes its server time with the seasons needs the "auto" option (it switches on the US daylight
  saving dates, judged by the date only). Check one November trade after importing.
