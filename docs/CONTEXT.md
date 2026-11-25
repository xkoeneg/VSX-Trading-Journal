# Context bundles (hand a page to Claude in ONE file)

When a Claude chat runs out of usage you can continue in another account without re-explaining
anything: build a bundle for the page you're working on and send that single file.

```
npm run context -- trade-history
npm run context -- dashboard --task "make the table rows clickable"
npm run context -- add-trade --lean
```

This writes `context/<page>.md`. Attach that file to a new chat (any account) and say what you want.

## What goes into the file

- The page's own files, **and everything they import, all the way down** (components, providers,
  lib, types), so Claude doesn't need to ask for "one more file".
- The test next to each file, plus the shared test helpers (`src/test/*`).
- The rules and notes: `CLAUDE.md`, `docs/DESIGN_SYSTEM.md`, `docs/PROGRESS.md` (what is done, which
  SQL files must be run), `docs/WORKING_WITH_CLAUDE.md` (how you like replies and files).
- `package.json`, `tsconfig.json`, `src/styles.css` and `supabase/schema.sql`.
- A list of what was left out and which other files use the included ones.
- An opening note that tells Claude to use only this file, and not to ask for others.

## Page names

`dashboard`, `trade-history`, `add-trade`, `accounts`, `calendar`, `performance`, `discipline`,
`notebook`, `settings`, `profile`, `login`. Anything else is searched by its name in file paths, and
a real folder or file also works: `npm run context -- src/features/trades`. Several at once:
`npm run context -- trade-history add-trade`. Add your own names in `scripts/context-pages.mjs`.

## Options

| Option       | What it does                                                                              |
| ------------ | ----------------------------------------------------------------------------------------- |
| `--task "…"` | Writes your request into the file, so you only attach it                                  |
| `--lean`     | Lighter: only 2 import levels deep, and only the page's own tests (about 25% smaller)     |
| `--wide`     | Also includes the files that use the page's files (for changes to shared types/functions) |
| `--ui`       | Also includes the shadcn `components/ui` files                                            |
| `--no-tests` | Leaves tests out                                                                          |
| `--depth N`  | Follows imports only N levels deep                                                        |
| `--dry`      | Shows the file list and size without writing anything                                     |
| `--list`     | Shows the page names you can use                                                          |

Keep `docs/PROGRESS.md` up to date after each session: it is what the next chat reads first.
