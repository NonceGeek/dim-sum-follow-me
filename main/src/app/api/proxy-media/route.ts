import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const execFileAsync = promisify(execFile);
const MAX_BYTES = 80 * 1024 * 1024;

/** Node fetch ignores http(s)_proxy; curl honours it (needed on some local networks). */
async function downloadWithCurl(
  url: string,
): Promise<{ buf: Buffer; contentType: string }> {
  const tmpPath = join(tmpdir(), `proxy-media-${randomUUID()}`);
  try {
    const { stdout } = await execFileAsync(
      "curl",
      ["-sS", "-L", "--fail", "-o", tmpPath, "-w", "%{content_type}", url],
      {
        encoding: "utf8",
        maxBuffer: 1024 * 1024,
        // Allow large downloads; curl writes body to disk, not stdout.
      },
    );
    const buf = await fs.readFile(tmpPath);
    const contentType = stdout.trim() || "application/octet-stream";
    return { buf, contentType };
  } finally {
    await fs.unlink(tmpPath).catch(() => {});
  }
}

/** Block obvious SSRF targets; allow public http(s) media URLs. */
function assertPublicHttpUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("invalid url");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("url must be http(s)");
  }
  const host = url.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host === "0.0.0.0" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    /^169\.254\./.test(host)
  ) {
    throw new Error("url host not allowed");
  }
  return url;
}

/**
 * Server-side media fetch for the browser.
 * Cross-origin OSS links often play in <video> but block fetch()/WebAudio (CORS).
 */
export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("url")?.trim() ?? "";
  if (!raw) {
    return NextResponse.json({ error: "url is required" }, { status: 400 });
  }

  let target: URL;
  try {
    target = assertPublicHttpUrl(raw);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "invalid url" },
      { status: 400 },
    );
  }

  try {
    let buf: Uint8Array;
    let contentType = "application/octet-stream";

    try {
      const upstream = await fetch(target.toString(), {
        redirect: "follow",
        headers: { Accept: "*/*" },
      });
      if (!upstream.ok) {
        throw new Error(`upstream ${upstream.status}`);
      }
      const lengthHeader = upstream.headers.get("content-length");
      if (lengthHeader && Number(lengthHeader) > MAX_BYTES) {
        return NextResponse.json({ error: "file too large" }, { status: 413 });
      }
      buf = new Uint8Array(await upstream.arrayBuffer());
      contentType =
        upstream.headers.get("content-type") || "application/octet-stream";
    } catch (fetchErr) {
      console.warn("proxy-media fetch failed, trying curl:", fetchErr);
      const viaCurl = await downloadWithCurl(target.toString());
      buf = viaCurl.buf;
      contentType = viaCurl.contentType;
    }

    if (buf.byteLength > MAX_BYTES) {
      return NextResponse.json({ error: "file too large" }, { status: 413 });
    }

    return new NextResponse(Buffer.from(buf), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(buf.byteLength),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("proxy-media failed:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "proxy failed" },
      { status: 502 },
    );
  }
}
