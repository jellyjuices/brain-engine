import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { writeAtomic } from "./files.ts";
import { configValue } from "./home.ts";

export interface UpdateState {
  current: string;
  latest: string;
  notes: string;
  checked: string;
  etag: string;
}

const REPO_NAME = /^[\w.-]+\/[\w.-]+$/;
const TAG = /^v?(\d+\.\d+\.\d+)$/;
const WAIT_MS = 15_000;

export function engineVersion(): string {
  const pkg = JSON.parse(readFileSync(new URL("../../../package.json", import.meta.url), "utf8")) as { version: string };
  return pkg.version;
}

const updatePath = (root: string) => join(root, ".brain", "update.json");

export function readUpdate(root: string): UpdateState | null {
  if (!existsSync(updatePath(root))) return null;
  try {
    const state = JSON.parse(readFileSync(updatePath(root), "utf8")) as UpdateState | null;
    return typeof state?.latest === "string" ? state : null;
  } catch {
    return null;
  }
}

async function nextState(res: Response, saved: UpdateState | null): Promise<UpdateState | null> {
  const seen = { current: engineVersion(), checked: new Date().toISOString() };
  if (res.status === 304) return saved && { ...saved, checked: seen.checked };
  if (res.status !== 200) return null;
  const release = (await res.json()) as { tag_name?: string; body?: string | null };
  const latest = TAG.exec(release.tag_name ?? "")?.[1];
  return latest ? { ...seen, latest, notes: release.body ?? "", etag: res.headers.get("etag") ?? "" } : null;
}

export function updateRepo(): string | undefined {
  const repo = configValue("BRAIN_UPDATES_FROM")?.trim();
  return repo && REPO_NAME.test(repo) ? repo : undefined;
}

export async function checkForUpdate(root: string, get: typeof fetch = fetch): Promise<UpdateState | null> {
  try {
    const repo = updateRepo();
    if (!repo) return null;
    const saved = readUpdate(root);
    const headers = { Accept: "application/vnd.github+json", "User-Agent": "brain-engine", ...(saved?.etag && { "If-None-Match": saved.etag }) };
    const res = await get(`https://api.github.com/repos/${repo}/releases/latest`, { headers, signal: AbortSignal.timeout(WAIT_MS) });
    const state = await nextState(res, saved);
    if (state) writeAtomic(updatePath(root), `${JSON.stringify(state, null, 2)}\n`);
    return state;
  } catch {
    return null;
  }
}
