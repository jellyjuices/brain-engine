import { createHash } from "node:crypto";
import { type Outside, UpdateError } from "./outside.ts";

const HOSTS = /^(github\.com|[\w-]+\.githubusercontent\.com)$/;
const MAX_HOPS = 5;
const MAX_ARCHIVE = 200 * 1024 * 1024;
const MAX_SUMS = 64 * 1024;
const TIMEOUT_MS = 10 * 60_000;

const NO_DOWNLOAD = "The download did not work. Try again later.";
const WRONG_FILE = "The download does not match the release, so nothing changed.";

const archiveName = (version: string) => `brain-engine-${version}.tar.gz`;

function safeUrl(address: string): URL {
  const url = new URL(address);
  if (url.protocol !== "https:" || !HOSTS.test(url.hostname)) throw new Error(`The release sent the download to ${url.origin}`);
  return url;
}

async function follow(address: string, outside: Outside, signal: AbortSignal): Promise<Response> {
  let url = safeUrl(address);
  for (let hop = 0; hop <= MAX_HOPS; hop++) {
    const res = await outside.fetch(url.href, { redirect: "manual", headers: { "User-Agent": "brain-engine" }, signal });
    const next = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
    if (!next) return res;
    url = safeUrl(new URL(next, url).href);
  }
  throw new Error("Too many redirects");
}

async function readUpTo(res: Response, limit: number): Promise<Buffer> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of res.body ?? []) {
    size += chunk.length;
    if (size > limit) throw new Error(`The file is over ${limit} bytes`);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function download(address: string, limit: number, outside: Outside): Promise<Buffer> {
  try {
    const res = await follow(address, outside, AbortSignal.timeout(TIMEOUT_MS));
    if (res.status !== 200) throw new Error(`Status ${res.status}`);
    return await readUpTo(res, limit);
  } catch (err) {
    outside.log(`${address}: ${(err as Error).message}`);
    throw new UpdateError(NO_DOWNLOAD);
  }
}

function sumFor(sums: string, name: string): string | undefined {
  const lines = sums.split("\n").map((line) => /^([0-9a-f]{64}) [ *](.+)$/.exec(line.trim()));
  return lines.find((match) => match?.[2] === name)?.[1];
}

export async function downloadRelease(repo: string, version: string, outside: Outside): Promise<Buffer> {
  const folder = `https://github.com/${repo}/releases/download/v${version}`;
  const name = archiveName(version);
  const wanted = sumFor((await download(`${folder}/SHA256SUMS`, MAX_SUMS, outside)).toString("utf8"), name);
  const archive = await download(`${folder}/${name}`, MAX_ARCHIVE, outside);
  const found = createHash("sha256").update(archive).digest("hex");
  if (found === wanted) return archive;
  outside.log(`${name}: SHA256SUMS says ${wanted ?? "nothing"}, the file is ${found}`);
  throw new UpdateError(WRONG_FILE);
}
