// Finds which files a page needs: it follows every import (and vi.mock) from the page's files,
// all the way down, and picks up each file's test. Plain Node, no packages.
import fs from "node:fs";
import path from "node:path";

const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  ".output",
  ".vinxi",
  ".tanstack",
  "context",
  "coverage",
]);
const CODE = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".css", ".json"];
const IMPORT_PATTERNS = [
  /\bfrom\s*["']([^"']+)["']/g, // import x from "…" / export … from "…"
  /\bimport\s*["']([^"']+)["']/g, // import "…"
  /\bimport\(\s*["']([^"']+)["']/g, // import("…")
  /\bvi\.(?:mock|importActual)\(\s*["']([^"']+)["']/g, // vi.mock("…")
];

export const toPosix = (p) => p.split(path.sep).join("/");

/** Every file under `dir` (relative posix paths), skipping build output and node_modules. */
export function listFiles(root, dir = "") {
  const out = [];
  for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name))
        out.push(...listFiles(root, path.posix.join(dir, entry.name)));
    } else out.push(path.posix.join(dir, entry.name));
  }
  return out;
}

const isFile = (root, rel) => {
  try {
    return fs.statSync(path.join(root, rel)).isFile();
  } catch {
    return false;
  }
};

/** Turns an import path into a project file (relative posix path), or null for packages. */
export function resolveImport(root, fromFile, spec) {
  let base;
  if (spec.startsWith("@/")) base = path.posix.join("src", spec.slice(2));
  else if (spec.startsWith("."))
    base = path.posix.normalize(path.posix.join(path.posix.dirname(fromFile), spec));
  else return null;
  const candidates = [base, ...CODE.map((e) => base + e), ...CODE.map((e) => `${base}/index${e}`)];
  return candidates.find((c) => isFile(root, c)) ?? null;
}

export function importsOf(root, rel) {
  if (!/\.(tsx?|jsx?|mjs|css)$/.test(rel)) return [];
  const text = fs.readFileSync(path.join(root, rel), "utf8");
  const found = new Set();
  for (const pattern of IMPORT_PATTERNS) {
    for (const m of text.matchAll(pattern)) {
      const file = resolveImport(root, rel, m[1]);
      if (file) found.add(file);
    }
  }
  return [...found];
}

/** The test file that sits next to a source file, if any. */
export function testOf(root, rel) {
  const base = rel.replace(/\.(tsx?|jsx?)$/, "");
  return [".test.ts", ".test.tsx"].map((e) => base + e).find((c) => isFile(root, c)) ?? null;
}

/**
 * Starting from `entries`, collects every file they need. `skip(file)` marks files to leave out
 * (they are not followed). `maxDepth` stops following imports that many steps from the page;
 * `tests` is "all" (every file's test), "page" (only the page's own) or "none". Returns the reason
 * for each file.
 */
export function crawl(root, entries, skip, { maxDepth = Infinity, tests = "all" } = {}) {
  const reasons = new Map();
  const skipped = new Set();
  const queue = entries.map((file) => [file, "page", 0]);
  while (queue.length > 0) {
    const [file, why, depth] = queue.shift();
    if (reasons.has(file) || skipped.has(file)) continue;
    if (skip(file)) {
      skipped.add(file);
      continue;
    }
    reasons.set(file, why);
    if (depth < maxDepth) {
      for (const dep of importsOf(root, file)) queue.push([dep, `used by ${file}`, depth + 1]);
    }
    const wantTest = tests === "all" || (tests === "page" && depth === 0);
    const test = wantTest ? testOf(root, file) : null;
    if (test) queue.push([test, `test of ${file}`, depth + 1]);
  }
  return { reasons, skipped };
}

/** Which files import each file (for "who else would break if this changes"). */
export function importerMap(root, files) {
  const map = new Map();
  for (const file of files) {
    for (const dep of importsOf(root, file)) {
      map.set(dep, [...(map.get(dep) ?? []), file]);
    }
  }
  return map;
}
