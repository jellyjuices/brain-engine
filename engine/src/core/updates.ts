import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { UpdateStatus } from "../interface/api-types-update.ts";
import { ENGINE_ROOT, engineSource, engineVersion } from "./engine.ts";
import { writeAtomic } from "./files.ts";
import { configValue } from "./home.ts";
import { readRun } from "../update/run-state.ts";

const TIMEOUT_MS = 10_000;

interface Saved {
  current?: string;
  latest?: string;
  notes?: string;
  checked?: string;
  etag?: string;
  checkFailed?: true;
}

export type CheckResult = "checked" | "no-feed" | "failed";

export interface CheckOptions {
  fetch?: typeof fetch;
  engine?: string;
  now?: Date;
}

const updateFile = (root: string) => join(root, ".brain", "update.json");

const save = (root: string, saved: Saved) => writeAtomic(updateFile(root), `${JSON.stringify(saved, null, 2)}\n`);

export function updatesFrom(): string | undefined {
  const repo = process.env.BRAIN_UPDATES_FROM || configValue("BRAIN_UPDATES_FROM");
  return repo && /^[\w.-]+\/[\w.-]+$/.test(repo) ? repo : undefined;
}

export function compareVersions(a: string, b: string): number {
  const parts = (v: string) => v.split(".").map(Number);
  const [left, right] = [parts(a), parts(b)];
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const diff = (left[i] ?? 0) - (right[i] ?? 0);
    if (diff) return Math.sign(diff);
  }
  return 0;
}

function readSaved(root: string): Saved {
  const file = updateFile(root);
  if (!existsSync(file)) return {};
  try {
    return (JSON.parse(readFileSync(file, "utf8")) as Saved | null) ?? {};
  } catch {
    return {};
  }
}

export function readUpdate(root: string, engine = ENGINE_ROOT): UpdateStatus {
  const { latest, notes, checked, checkFailed } = readSaved(root);
  const current = engineVersion(engine);
  const ready = !!latest && compareVersions(latest, current) > 0;
  const run = readRun(root, current);
  const saved = Object.fromEntries(Object.entries({ latest, notes, checked, checkFailed }).filter(([, value]) => value));
  return { current, ...saved, ready, source: engineSource(engine), ...(run && { run }) };
}

async function releaseFrom(res: Response): Promise<Saved | undefined> {
  const body = (await res.json()) as { tag_name?: unknown; body?: unknown } | null;
  const latest = typeof body?.tag_name === "string" ? /^v?(\d+\.\d+\.\d+)$/.exec(body.tag_name)?.[1] : undefined;
  if (!latest) return undefined;
  const notes = typeof body!.body === "string" ? body!.body.trim() : "";
  const etag = res.headers.get("etag") ?? undefined;
  return { latest, notes: notes || undefined, etag };
}

async function answerFrom(res: Response, saved: Saved): Promise<Saved | undefined> {
  if (res.status === 304) return saved;
  if (res.status === 404) return {};
  return res.status === 200 ? releaseFrom(res) : undefined;
}

async function ask(repo: string, saved: Saved, send: typeof fetch): Promise<Saved | undefined> {
  try {
    const res = await send(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: { Accept: "application/vnd.github+json", "User-Agent": "brain-engine", ...(saved.etag && { "If-None-Match": saved.etag }) },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return await answerFrom(res, saved);
  } catch {
    return undefined;
  }
}

export async function checkUpdate(root: string, opts: CheckOptions = {}): Promise<CheckResult> {
  const repo = updatesFrom();
  if (!repo) return "no-feed";
  const saved = readSaved(root);
  const answer = await ask(repo, saved, opts.fetch ?? fetch);
  if (!answer) {
    save(root, { ...saved, checkFailed: true });
    return "failed";
  }
  save(root, { ...answer, checkFailed: undefined, current: engineVersion(opts.engine ?? ENGINE_ROOT), checked: (opts.now ?? new Date()).toISOString() });
  return "checked";
}
