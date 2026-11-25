// The names you can type after `npm run context --`. Each one says which files the page starts
// from: `paths` (files or folders, "/" at the end = folder) and `words` (every source file whose
// path contains one of them). The script then follows all imports from there. Add a line here when
// you add a page. Anything not listed is searched by its own name, and a real file or folder path
// (src/features/trades) always works too.
export const PAGES = {
  dashboard: { about: "Dashboard and its cards", words: ["dashboard"] },
  trades: {
    about: "Trade History and the New trade form",
    words: ["trades", "trade-history"],
    paths: ["src/routes/trades.tsx"],
  },
  "trade-history": {
    about: "Trade History (same as trades)",
    words: ["trades", "trade-history"],
    paths: ["src/routes/trades.tsx"],
  },
  "add-trade": {
    about: "Add / Edit Trade modal only",
    words: [
      "trade-dialog",
      "trade-form",
      "trade-main",
      "trade-strategy",
      "trade-charts",
      "trade-reflection",
      "journal-field",
      "timeframe-card",
      "symbol-field",
      "session-field",
    ],
  },
  accounts: { about: "Accounts: dialog, card, selector, payouts", words: ["accounts"] },
  settings: { about: "Settings and Profile dialogs", words: ["settings", "profile"] },
  profile: { about: "Settings and Profile dialogs", words: ["settings", "profile"] },
  calendar: { about: "Performance calendar", words: ["calendar"] },
  performance: { about: "Performance page", words: ["performance"] },
  discipline: { about: "Discipline tracker", words: ["discipline"] },
  notebook: { about: "Notebook", words: ["notebook"] },
  layout: {
    about: "Sidebar, top bar, app shell",
    paths: ["src/components/layout/", "src/config/"],
  },
  theme: { about: "Colors / theme only (the always-included files are enough)" },
  newpage: {
    about: "Build a new page: npm run context -- newpage <name>",
    paths: [
      "src/config/",
      "src/routes/trades.tsx",
      "src/features/dashboard/dashboard-page.tsx",
      "src/components/common/page.tsx",
      "src/components/common/page-placeholder.tsx",
    ],
  },
};

/** Always sent, whatever the page: the rules, the look, the shape of the data and the tests' helpers. */
export const CORE = [
  "CLAUDE.md",
  "docs/DESIGN_SYSTEM.md",
  "docs/PROGRESS.md",
  "docs/WORKING_WITH_CLAUDE.md",
  "package.json",
  "tsconfig.json",
  "vite.config.ts",
  "vitest.config.ts",
  "eslint.config.js",
  "eslint.config.mjs",
  "src/styles.css",
  "supabase/schema.sql",
];

/** Always sent too: folders whose files every page may touch. */
export const CORE_DIRS = ["src/types", "src/test"];
