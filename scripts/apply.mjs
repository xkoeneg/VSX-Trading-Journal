#!/usr/bin/env node
/**
 * Applies a Claude reply (or an edited context bundle) to your project.
 *
 * Claude answers with:   ## src/path/to/file.tsx
 *                        ```tsx
 *                        ...complete file...
 *                        ```
 * Save that reply as a .md/.txt file, then:
 *
 *   npm run context:apply -- reply.md          (shows changes, asks before writing)
 *   npm run context:apply -- reply.md --yes    (no question)
 *
 * Safety: only src/**, docs/**, supabase/**, scripts/**, CLAUDE.md and README.md can be written; routeTree.gen.ts,
 * package.json and anything outside the project are skipped. Originals are backed up to
 * context/backup-<time>/ before anything is overwritten.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, normalize, sep } from "node:path";
import { createInterface } from "node:readline/promises";

const ROOT = process.cwd();
const args = process.argv.slice(2);
const yes = args.includes("--yes") || args.includes("-y");
const input = args.find((a) => !a.startsWith("-"));

if (!input || !existsSync(input)) {
  console.log("Usage: npm run context:apply -- <reply.md> [--yes]");
  if (input) console.log(`\nFile not found: ${input}`);
  process.exit(input ? 1 : 0);
}

/** Parse "## path" + fenced block pairs. */
function parseSections(text) {
  const lines = text.replaceAll("\r\n", "\n").split("\n");
  const sections = [];
  const heading = /^#{1,4}\s+`?([\w@.\-/\\[\]$()]+\.[A-Za-z0-9]+)`?\s*$/;
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(heading);
    if (!m) continue;
    let j = i + 1;
    while (j < lines.length && lines[j].trim() === "") j++;
    const open = lines[j]?.match(/^(`{3,})[\w-]*\s*$/);
    if (!open) continue;
    const fence = open[1];
    const body = [];
    let k = j + 1;
    while (k < lines.length && !(lines[k].startsWith(fence) && lines[k].trim() === fence))
      body.push(lines[k++]);
    if (k >= lines.length) continue; // unclosed fence → ignore (likely truncated reply)
    sections.push({ path: m[1].replaceAll("\\", "/"), content: body.join("\n") });
    i = k;
  }
  return sections;
}

function checkPath(p) {
  const clean = normalize(p).replaceAll("\\", "/");
  if (clean.startsWith("../") || clean.startsWith("/") || /^[A-Za-z]:/.test(clean))
    return "outside the project";
  if (clean.endsWith("routeTree.gen.ts")) return "auto-generated (never edit)";
  if (clean === "package.json") return "apply package.json changes by hand";
  const ok =
    clean.startsWith("src/") ||
    clean.startsWith("docs/") ||
    clean.startsWith("supabase/") ||
    clean.startsWith("scripts/") ||
    clean === "CLAUDE.md" ||
    clean === "README.md";
  return ok ? null : "not an allowed location";
}

const sections = parseSections(readFileSync(input, "utf8"));
// Last one wins if a path appears twice.
const byPath = new Map(sections.map((s) => [s.path, s.content]));

const plan = [];
const skipped = [];
for (const [path, content] of byPath) {
  const reason = checkPath(path);
  if (reason) {
    skipped.push(`${path}  (${reason})`);
    continue;
  }
  const abs = join(ROOT, path);
  const next = content.replace(/\n*$/, "\n");
  if (!existsSync(abs)) {
    plan.push({
      path,
      abs,
      next,
      kind: "NEW",
      eol: "\n",
      note: `${next.split("\n").length - 1} lines`,
    });
    continue;
  }
  const prev = readFileSync(abs, "utf8");
  const eol = prev.includes("\r\n") ? "\r\n" : "\n";
  if (prev.replaceAll("\r\n", "\n") === next) continue; // identical
  const a = prev.replaceAll("\r\n", "\n").split("\n").length;
  const b = next.split("\n").length;
  plan.push({ path, abs, next, kind: "CHANGED", eol, note: `${a - 1} → ${b - 1} lines` });
}

console.log(`\nRead ${sections.length} file section(s) from ${input}\n`);
if (plan.length === 0) {
  console.log("Nothing to change — your files already match.");
} else {
  for (const p of plan) console.log(`  ${p.kind.padEnd(8)} ${p.path}  (${p.note})`);
}
if (skipped.length) {
  console.log("\nSkipped:");
  for (const s of skipped) console.log(`  ${s}`);
}
if (plan.length === 0) process.exit(0);

if (!yes) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = (
    await rl.question(`\nApply ${plan.length} change(s)? Originals are backed up first. (y/N) `)
  )
    .trim()
    .toLowerCase();
  rl.close();
  if (answer !== "y" && answer !== "yes") {
    console.log("Cancelled. Nothing was changed.");
    process.exit(0);
  }
}

const stamp = new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15);
const backupDir = join(ROOT, "context", `backup-${stamp}`);
for (const p of plan) {
  if (p.kind === "CHANGED") {
    const dest = join(backupDir, p.path);
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(p.abs, dest);
  }
  mkdirSync(dirname(p.abs), { recursive: true });
  writeFileSync(p.abs, p.eol === "\r\n" ? p.next.replaceAll("\n", "\r\n") : p.next);
}
console.log(`\nDone. ${plan.length} file(s) written.`);
if (plan.some((p) => p.kind === "CHANGED"))
  console.log(`Backup of the originals: context${sep}backup-${stamp}`);
console.log("Next: npm run dev (or npm run check)");
