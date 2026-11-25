# Paste into the docs (then delete this file)

## docs/DESIGN_SYSTEM.md → under "Layout"

Sidebar (`components/layout/`): `AppSidebar` = a soft green radial glow behind the header, `ProfileMenu` (brand tile with a glow, name, tagline and a `ChevronsUpDown`; opens the Profile / Settings / Sign out popover), `SidebarNav`, and the `StreakCard` footer (flame tile, days, a 7-segment week bar lit up to the streak; collapses to one flame tile).
`SidebarNav`: groups are separated by space and a 10px spaced uppercase label (the chevron shows on hover), no boxes or dividers. A link is `h-10 rounded-xl`, its icon sits on a `size-7` chip; the open page has `bg-sidebar-accent`, a 1px primary inset ring, a glowing 2px edge on the left and its icon chip in `bg-primary/15 text-primary`; hover = `bg-sidebar-accent/60`. In the collapsed icon rail the chip and edge are dropped (the shadcn 32px square stays). Badges: the pill after a link is ALWAYS the real number of things on that page (a quiet `num` pill, green when that page is open, hidden at 0, "99+" above 99): Trade History = trades, Market Notices = notices, Knowledge Wiki = concepts, Notebook = notes (not the trash). Nothing is written in `config/navigation.ts` any more (the static `badge` field and the "New" pill were removed: "New" never went away once you had seen the page). The Notebook count comes from `useNotebookCount`, which asks the database for just the number until the Notebook page has loaded the notes, then counts the loaded ones, so the sidebar never downloads note bodies.

## docs/PROGRESS.md → under "Done"

- Sidebar redesigned (see Layout in DESIGN_SYSTEM): grouped labels without boxes, icon chips, glowing active edge, "New" pill with a live dot, a glow behind the brand, a streak card with a week bar. Market Notices now shows its real count.

## Icon rail (collapsed sidebar) and why it is seamless

The rail is 48px. Nothing in the sidebar changes size or position in one jump when it collapses or expands: that is what made the logo "race ahead" of the width before. Rules for anything new in the sidebar:
- Never switch an element between "full width" and a fixed square (`size-9`, `justify-center`, `hidden`). Keep it `w-full` and animate only paddings / margins / heights / opacity.
- Use the sidebar's own timing on every transition: `duration-200 ease-linear` (it is what `ui/sidebar` uses for the width).
- Hide things by fading (`opacity-0`) and clipping (`overflow-hidden`), not `display: none`, so the layout does not jump.
Numbers: groups `px-3 → px-1.5`, header `px-3 → px-1.5`, footer `p-3 → px-1.5`; a link is `h-9 w-full` with `pl-2.5 → pl-1` (36px wide in the rail = 4px + a 28px icon chip + 4px); the profile button `p-2 → p-0.5` around the 32px logo (2 + 32 + 2). Group labels shrink to `h-0` and fade, a short divider fades in between groups, the streak card collapses (`max-h`) while the flame tile expands. Links are plain `<Link>`s with a `Tooltip` (shown only when collapsed) instead of `SidebarMenuButton`, because shadcn's button forces `size-8!` when collapsed, which is exactly the jump. All of it is driven by CSS from the sidebar's `data-collapsible`, not by a JavaScript flag, so a phone's sheet (never collapsed) is always the full sidebar; `collapsed` is only passed to `SidebarNav` to keep the groups open and to enable the tooltips (`state === "collapsed" && !isMobile`).

- Sidebar badges are now real counts for Trade History, Market Notices, Knowledge Wiki and Notebook (the static "New" on the wiki is gone).
