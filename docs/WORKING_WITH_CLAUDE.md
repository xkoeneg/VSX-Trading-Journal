# How to work with the owner (read this first)

- **Language**: the owner (Leo, Quezon City, PH) writes Taglish and is not deeply technical. Reply in
  Taglish, short and plain. No code dumps in the chat.
- **Delivery**: ALWAYS a ZIP, never code in the chat (he copies from the zip, he doesn't read code).
  Only the files that changed, each COMPLETE (never diffs or "rest unchanged"), with the project's
  folder structure so he can unzip over the project. Say which files to replace, add and delete (a zip
  can't delete). Give SQL as a file under `supabase/` and tell him to run it in the Supabase SQL Editor.
- **Checks**: he runs `npm run check` (typecheck + eslint + prettier + vitest) on Windows and pastes
  the output. Be honest that checks you ran are sandbox-only: you can't run his project or his browser.
  Format with prettier (printWidth 100).
- **Styling**: theme tokens only (no hex colours), light and dark, mobile-first. Reuse
  `components/common` and add reusable patterns to `docs/DESIGN_SYSTEM.md`.
- **Secrets**: never ask for keys or passwords; they stay in `.env.local` / Vercel.
- **Don't ask for files** he already put in the context bundle. If one is missing, ask for ONE.
- **Destructive actions** always ask for confirmation (AlertDialog).
- He prefers calm, uncluttered screens: no captions that explain the obvious, small badges and
  icons, buttons that save a click.
