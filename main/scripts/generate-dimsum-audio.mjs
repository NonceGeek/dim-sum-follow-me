#!/usr/bin/env node
/**
 * Generate Cantonese TTS audio for the 常见点心 collection via DashScope.
 *
 * Reads the questions in src/data/categoryDianxin.ts, synthesizes each
 * `yueText` with qwen3-tts-flash in a female Cantonese voice, and writes
 * <out>/<originalText>.wav.
 *
 * Usage (from main/):
 *   node scripts/generate-dimsum-audio.mjs --out public/audio/dimsum            # skip files that already exist
 *   node scripts/generate-dimsum-audio.mjs --out public/audio/dimsum --force    # regenerate everything
 *   node scripts/generate-dimsum-audio.mjs --out public/audio/dimsum 虾饺 蛋挞   # only these items
 *
 * Options:
 *   --out <dir>     – required, output folder (absolute, or relative to the current directory)
 *   --voice <name>  – optional, default Kiki (Cantonese female); Rocky is the male voice
 *   --force         – overwrite existing files
 *
 * Environment variables:
 *   DASHSCOPE_API_KEY     – required
 *   DASHSCOPE_TTS_MODEL   – optional, default qwen3-tts-flash
 */
import { execFile } from "node:child_process";
import { mkdir, readFile, writeFile, access } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, promisify } from "node:util";

const execFileAsync = promisify(execFile);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA_FILE = path.join(ROOT, "src/data/categoryDianxin.ts");

const { values: opts, positionals: only } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: "string" },
    voice: { type: "string", default: "Kiki" },
    force: { type: "boolean", default: false },
  },
});

const API_KEY = process.env.DASHSCOPE_API_KEY || "";
const MODEL = process.env.DASHSCOPE_TTS_MODEL || "qwen3-tts-flash";
const VOICE = opts.voice;
const TTS_ENDPOINT =
  "https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation";

async function loadItems() {
  const source = await readFile(DATA_FILE, "utf8");
  // Each question declares originalText before yueText.
  const re = /originalText:\s*"([^"]+)",\s*yueText:\s*"([^"]+)"/g;
  return [...source.matchAll(re)].map(([, originalText, yueText]) => ({
    originalText,
    yueText,
  }));
}

async function exists(file) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

// Node's built-in fetch ignores http(s)_proxy; curl honours it.
async function curl(args) {
  const { stdout } = await execFileAsync(
    "curl",
    ["-sS", "--fail-with-body", ...args],
    { encoding: "buffer", maxBuffer: 64 * 1024 * 1024 },
  ).catch((err) => {
    const detail = err.stdout?.toString() || err.stderr?.toString() || err.message;
    throw new Error(detail.trim());
  });
  return stdout;
}

async function synthesize(text) {
  const raw = await curl([
    "-X",
    "POST",
    TTS_ENDPOINT,
    "-H",
    `Authorization: Bearer ${API_KEY}`,
    "-H",
    "Content-Type: application/json",
    "-d",
    JSON.stringify({
      model: MODEL,
      input: { text, voice: VOICE, language_type: "Chinese" },
    }),
  ]);
  const body = JSON.parse(raw.toString("utf8"));
  // The returned URL is temporary (expires in ~24h), so download it right away.
  const url = body?.output?.audio?.url;
  if (!url) throw new Error(`TTS response has no audio url: ${JSON.stringify(body)}`);

  return curl(["-L", url]);
}

async function main() {
  if (!API_KEY) {
    console.error("Missing DASHSCOPE_API_KEY");
    process.exit(1);
  }

  if (!opts.out) {
    console.error("Missing --out <dir>, e.g. --out public/audio/dimsum");
    process.exit(1);
  }
  const outDir = path.resolve(opts.out);
  const force = opts.force;

  let items = await loadItems();
  if (only.length) items = items.filter((it) => only.includes(it.originalText));
  if (!items.length) {
    console.error("No matching dim sum items found.");
    process.exit(1);
  }

  await mkdir(outDir, { recursive: true });
  console.log(`voice ${VOICE} -> ${outDir}`);

  let failed = 0;
  for (const { originalText, yueText } of items) {
    const outFile = path.join(outDir, `${originalText}.wav`);
    if (!force && (await exists(outFile))) {
      console.log(`skip  ${originalText} (exists)`);
      continue;
    }
    try {
      const audio = await synthesize(yueText);
      await writeFile(outFile, audio);
      console.log(`ok    ${originalText} <- ${yueText} (${audio.length} bytes)`);
    } catch (err) {
      failed++;
      console.error(`fail  ${originalText}: ${err.message}`);
    }
  }

  if (failed) process.exit(1);
}

main();
