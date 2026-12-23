import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { writeAtomic } from "../core/files.ts";
import type { UpdateRun, UpdateStep } from "../interface/api-types-update.ts";

const START_LIMIT_MS = 60_000;
const LOCK_WAIT_MS = 500;
const STOPPED = "The update stopped before it ended. Try again.";

export interface SavedRun extends UpdateRun {
  at: string;
  waiting?: true;
  passed?: UpdateStep[];
}

const runFile = (root: string) => join(root, ".brain", "update-run.json");

export function savedRun(root: string): SavedRun | undefined {
  const file = runFile(root);
  if (!existsSync(file)) return undefined;
  try {
    return (JSON.parse(readFileSync(file, "utf8")) as SavedRun | null) ?? undefined;
  } catch {
    return undefined;
  }
}

export function saveRun(root: string, run: Omit<SavedRun, "at">): void {
  writeAtomic(runFile(root), `${JSON.stringify({ ...run, at: new Date().toISOString() }, null, 2)}\n`);
}

export function putBack(root: string, before: SavedRun | undefined): void {
  if (before) writeAtomic(runFile(root), `${JSON.stringify(before, null, 2)}\n`);
  else rmSync(runFile(root), { force: true });
}

export function holdLock(root: string, waitMs = LOCK_WAIT_MS): (() => void) | undefined {
  mkdirSync(join(root, ".brain"), { recursive: true });
  const db = new DatabaseSync(join(root, ".brain", "update-lock.db"));
  try {
    db.exec(`PRAGMA busy_timeout = ${waitMs}; BEGIN EXCLUSIVE`);
    return () => db.close();
  } catch {
    db.close();
    return undefined;
  }
}

function lockIsFree(root: string): boolean {
  const release = holdLock(root, 0);
  release?.();
  return !!release;
}

export function isWaiting(run: SavedRun | undefined): run is SavedRun {
  return !!run?.waiting && run.state === "running" && Date.now() - Date.parse(run.at) < START_LIMIT_MS;
}

export function isLive(root: string, run = savedRun(root)): boolean {
  return run?.state === "running" && (isWaiting(run) || !lockIsFree(root));
}

export function endOfDeadRun({ to, step, at }: SavedRun, current: string): UpdateRun {
  return { to, step, state: to === current ? "appFailed" : "failed", reason: STOPPED, finished: at };
}

export function readRun(root: string, current: string): UpdateRun | undefined {
  const run = savedRun(root);
  if (!run) return undefined;
  const { to, step, state, reason, finished } = run;
  if (state !== "running" || isLive(root, run)) return { to, step, state, ...(reason && { reason }), ...(finished && { finished }) };
  return endOfDeadRun(run, current);
}
