#!/usr/bin/env node
/**
 * Snapshot `git log` into src/data/buildHistory.json for the /history page.
 *
 * Every commit becomes a "buidl" event. The JSON is committed so hosts that
 * build without the .git folder still render the page; if git is unavailable
 * the existing file is left untouched.
 *
 * Usage (from main/):
 *   node scripts/generate-build-history.mjs
 */
import { execFileSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_FILE = path.join(ROOT, "src/data/buildHistory.json");

// Unit/record separators keep commit subjects with "|" or newlines intact.
const FS = "\x1f";
const RS = "\x1e";

function readGitLog() {
  const raw = execFileSync(
    "git",
    [
      "log",
      "--no-merges",
      `--format=${RS}%H${FS}%h${FS}%aI${FS}%an${FS}%s`,
      "--shortstat",
    ],
    { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  );

  return raw
    .split(RS)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => {
      const [header, ...rest] = chunk.split("\n");
      const [hash, shortHash, date, author, subject] = header.split(FS);
      const stat = rest.join(" ");
      const num = (re) => Number(stat.match(re)?.[1] ?? 0);
      return {
        tag: "buidl",
        hash,
        shortHash,
        date,
        author,
        subject,
        files: num(/(\d+) files? changed/),
        insertions: num(/(\d+) insertions?\(\+\)/),
        deletions: num(/(\d+) deletions?\(-\)/),
      };
    });
}

let events;
try {
  events = readGitLog();
} catch (err) {
  console.warn(`git log unavailable, keeping existing ${path.relative(ROOT, OUT_FILE)}: ${err.message}`);
  process.exit(0);
}

await writeFile(
  OUT_FILE,
  JSON.stringify({ generatedAt: new Date().toISOString(), events }, null, 2) + "\n",
);
console.log(`wrote ${events.length} buidl events -> ${path.relative(ROOT, OUT_FILE)}`);
