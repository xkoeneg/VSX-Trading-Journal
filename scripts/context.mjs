#!/usr/bin/env node

// One-file hand-off for Claude: `npm run context -- trade-history` writes context/trade-history.md with
// the page, everything it imports (all the way down), their tests, the shared types and test helpers,
// the project rules and the database schema. Send that ONE file to Claude. See docs/CONTEXT.md.
import fs from "node:fs";
import path from "node:path";
import { crawl, importerMap, listFiles, toPosix } from "./context-graph.mjs";
import { CORE, CORE_DIRS, PAGES } from "./context-pages.mjs";

const root = process.cwd();
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? (args[i + 1] ?? "") : "";
};
const valueIndexes = new Set(
  ["--task", "--out", "--depth"].flatMap((n) =>
    args.indexOf(n) >= 0 ? [args.indexOf(n) + 1] : [],
  ),
);
const targets = args.filter((a, i) => !a.startsWith("--") && !valueIndexes.has(i));

const isCode = (f) => /\.(tsx?|jsx?|mjs|css)$/.test(f);
const isTest = (f) => /\.test\.(tsx?|jsx?)$/.test(f);
const exists = (f) => fs.existsSync(path.join(root, f));
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

if (!exists("src")) {
  console.error("Run this from the project folder (the one with package.json and src).");
  process.exit(1);
}

const all = listFiles(root).map(toPosix);
const src = all.filter((f) => f.startsWith("src/"));

if (targets.length === 0 || flag("--list")) {
  const folders = [
    ...new Set(
      src
        .filter((f) => /^src\/(features|routes)\//.test(f))
        .map((f) => f.split("/").slice(0, 3).join("/")),
    ),
  ];
  console.log(
    'Usage: npm run context -- <page> [more pages] [--task "what to do"] [--lean] [--wide] [--ui] [--dry]\n',
  );
  for (const [name, p] of Object.entries(PAGES)) console.log(`  ${name.padEnd(14)} ${p.about}`);
  console.log("Or a folder / file:", folders.slice(0, 12).join(", "), "…");
  process.exit(targets.length === 0 ? 1 : 0);
}

/** The files a page name points at: a file, a folder, a named page, or every source file with the keyword. */
function entriesFor(target) {
  const clean = target.replaceAll("\\", "/").replace(/^\.\//, "").replace(/\/$/, "");
  if (all.includes(clean)) return [clean];
  const inFolder = all.filter((f) => f.startsWith(`${clean}/`) && isCode(f));
  if (inFolder.length > 0) return inFolder;
  const page = PAGES[clean.toLowerCase()];
  const words = page ? (page.words ?? []) : [clean.toLowerCase()];
  const fromPaths = (page?.paths ?? []).flatMap((p) =>
    p.endsWith("/") ? all.filter((f) => f.startsWith(p) && isCode(f)) : all.filter((f) => f === p),
  );
  const key = (f) => f.toLowerCase().replace(/[_\s]/g, "-");
  const found = src.filter((f) => isCode(f) && !isTest(f) && words.some((w) => key(f).includes(w)));
  return [...fromPaths, ...found];
}

const entries = [...new Set(targets.flatMap(entriesFor))];
// A page with no starting files (like "theme") sends just the always-included files.
const onlyBase = targets.every(
  (t) => PAGES[t.toLowerCase()] && !PAGES[t.toLowerCase()].words && !PAGES[t.toLowerCase()].paths,
);
if (entries.length === 0 && !onlyBase) {
  console.error(`Nothing in src matches "${targets.join(" ")}". Try: npm run context -- --list`);
  process.exit(1);
}

const withUi = flag("--ui");
const skip = (f) => f === "src/routeTree.gen.ts" || (!withUi && f.startsWith("src/components/ui/"));
const coreFiles = [
  ...CORE.filter(exists),
  ...all.filter((f) => CORE_DIRS.some((d) => f.startsWith(`${d}/`)) && isCode(f)),
];
const lean = flag("--lean");
const depth = Number(option("--depth")) || (lean ? 2 : Infinity);
const tests = flag("--no-tests") ? "none" : lean ? "page" : "all";
const { reasons, skipped } = crawl(root, entries, skip, { maxDepth: depth, tests });
// The shared types and test helpers always come, with what they import.
const shared = crawl(root, coreFiles.filter(isCode), skip, { maxDepth: Infinity, tests: "none" });
for (const [f] of shared.reasons) if (!reasons.has(f)) reasons.set(f, "shared");
for (const f of entries) reasons.set(f, "page");
for (const f of coreFiles) if (!reasons.has(f) || !isCode(f)) reasons.set(f, "core");

// Files that use the page's files but weren't pulled in: shown, or added with --wide.
const importers = importerMap(root, src.filter(isCode));
const outside = new Map();
for (const f of reasons.keys()) {
  for (const user of importers.get(f) ?? []) {
    if (!reasons.has(user) && !skip(user)) outside.set(user, [...(outside.get(user) ?? []), f]);
  }
}
if (flag("--wide")) for (const [user, used] of outside) reasons.set(user, `uses ${used[0]}`);

const files = [...reasons.keys()].sort((a, b) => {
  const rank = (f) => (["core", "shared"].includes(reasons.get(f)) ? 0 : 1);
  return rank(a) - rank(b) || a.localeCompare(b);
});

const fenceFor = (text) =>
  "`".repeat(Math.max(3, ...[...text.matchAll(/`+/g)].map((m) => m[0].length + 1)));
const lang = (f) =>
  ({
    ts: "ts",
    tsx: "tsx",
    js: "js",
    mjs: "js",
    jsx: "jsx",
    css: "css",
    json: "json",
    md: "md",
    sql: "sql",
  })[f.split(".").pop()] ?? "";

const name = targets
  .map((t) => t.replace(/[^\w-]+/g, "_"))
  .join("+")
  .slice(0, 60);
const task = option("--task");
const uiNames = [...skipped]
  .filter((f) => f.startsWith("src/components/ui/"))
  .map((f) => path.posix.basename(f))
  .sort();
const migrations = all.filter((f) => /^supabase\/.*\.sql$/.test(f) && f !== "supabase/schema.sql");

const tree = {};
for (const f of src) {
  const dir = path.posix.dirname(f);
  (tree[dir] ??= []).push(path.posix.basename(f));
}

const out = [];
out.push(`# Context bundle: ${targets.join(" + ")}`, "");
out.push(
  `Made by \`scripts/context.mjs\` on ${new Date().toISOString().slice(0, 16).replace("T", " ")} (UTC).`,
  "",
);
out.push("## For Claude: how to use this file", "");
out.push(
  "- This ONE file has what you need: the page's files, everything they import (all the way down), the tests next to them, shared types, test helpers, the project rules (CLAUDE.md), the design system and the database schema.",
  "- Do NOT ask the user to send more files. If something is truly missing, look in “Not included” below and ask for at most ONE named file, once.",
  "- Follow CLAUDE.md and docs/WORKING_WITH_CLAUDE.md (reply language, format, how to deliver files). docs/PROGRESS.md says what is done and which SQL files must be run.",
  "- This file is input only: never send it back.",
  "",
);
out.push(
  "## How to reply (ALWAYS a ZIP, never code in the chat)",
  "",
  "- Deliver ONE ZIP (for example `vsx-changes.zip`) with the project's folder structure (`src/...`, `docs/...`, `supabase/...`). Build it in the sandbox and attach it with the file tool.",
  "- Do NOT write code, file contents or fenced code blocks in the chat reply, not even for a small change. The owner does not read code; he unzips over the project root.",
  '- Every file in the ZIP is COMPLETE (not a diff, no "…rest unchanged…"). Only include files that changed or are new. Don\'t touch or reformat the others. No node_modules, build output or scratch files.',
  "- If you add a reusable component or token, put the updated docs/DESIGN_SYSTEM.md in the same ZIP. Always update docs/PROGRESS.md too. SQL goes in a file under supabase/.",
  "- In the chat: short Taglish, what changed in plain words, then three lists: Replace, Add, Delete (a ZIP can't delete, so name the files to remove). Say what was only checked in the sandbox.",
  '- Only if you truly cannot create files in this chat: say so in ONE line first, then fall back to a heading "## <path>" + ONE fenced block with the COMPLETE file.',
  "",
);
out.push("## Task", "", task || "(the user will tell you in the chat)", "");
out.push(
  "## Included files",
  "",
  "| File | Why |",
  "| --- | --- |",
  ...files.map((f) => `| ${f} | ${reasons.get(f)} |`),
  "",
);
out.push("## Not included", "");
if (uiNames.length > 0)
  out.push(
    `- shadcn UI primitives (standard, don't edit): ${uiNames.join(", ")}. Add \`--ui\` to include them.`,
  );
if (migrations.length > 0)
  out.push(`- Older SQL migrations (schema.sql is the full picture): ${migrations.join(", ")}.`);
if (!flag("--wide") && outside.size > 0) {
  out.push(
    "- Files that import the included files (they may need changes if a shared type or function changes):",
  );
  for (const [user, used] of [...outside].slice(0, 60))
    out.push(`  - ${user} (uses ${[...new Set(used)].slice(0, 3).join(", ")})`);
  out.push("  Add `--wide` to include them.");
}
out.push("", "## Source folders (names only)", "", "```");
for (const dir of Object.keys(tree).sort()) out.push(`${dir}/ ${tree[dir].join(" ")}`);
out.push("```", "");
out.push("## Files", "");
for (const f of files) {
  const text = read(f);
  const fence = fenceFor(text);
  out.push(`### ${f}`, "", `${fence}${lang(f)}`, text.replace(/\s+$/, ""), fence, "");
}

const body = out.join("\n");
const kb = Math.round(body.length / 1024);
const tokens = Math.round(body.length / 3.6);
if (flag("--dry")) {
  console.log(files.map((f) => `${reasons.get(f) === "core" ? "core" : "    "}  ${f}`).join("\n"));
  console.log(
    `\n${files.length} files · ${kb} KB · about ${Math.round(tokens / 1000)}k tokens (nothing written)`,
  );
  process.exit(0);
}
const dir = option("--out") || "context";
fs.mkdirSync(path.join(root, dir), { recursive: true });
const target = path.posix.join(dir, `${name}.md`);
fs.writeFileSync(path.join(root, target), body);
console.log(
  `Wrote ${target}\n  ${files.length} files · ${kb} KB · about ${Math.round(tokens / 1000)}k tokens`,
);
if (tokens > 100_000)
  console.log("  Big: add --lean (page + what it imports + tests of the page) for a lighter file.");
console.log("Send that ONE file to Claude (and say what you want done).");
