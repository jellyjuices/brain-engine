import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { UpdateRun } from "../interface/api-types.ts";
import { writeAtomic } from "./files.ts";

const START_MS = 60_000;
const BUSY = 5;

const brainFile = (brain: string, name: string) => join(brain, ".brain", name);
const runFile = (brain: string) => brainFile(brain, "update-run.json");

export function savedRun(brain: string): UpdateRun | null {
  if (!existsSync(runFile(brain))) return null;
  try {
    const run = JSON.parse(readFileSync(runFile(brain), "utf8")) as UpdateRun | null;
    return Array.isArray(run?.steps) ? run : null;
  } catch {
    return null;
  }
}

export function saveRun(brain: string, run: UpdateRun): void {
  writeAtomic(runFile(brain), `${JSON.stringify(run, null, 2)}\n`);
}

export function lockUpdate(brain: string, waitMs = 0): (() => void) | null {
  mkdirSync(join(brain, ".brain"), { recursive: true });
  const db = new DatabaseSync(brainFile(brain, "update-lock.db"), { timeout: waitMs });
  try {
    db.exec("BEGIN EXCLUSIVE");
    return () => db.close();
  } catch (err) {
    db.close();
    if ((err as { errcode?: number }).errcode === BUSY) return null;
    throw err;
  }
}

function isRunning(brain: string): boolean {
  const unlock = lockUpdate(brain);
  unlock?.();
  return !unlock;
}

export const isActive = (run: UpdateRun | null) => run?.state === "waiting" || run?.state === "working";

function stopped(run: UpdateRun): UpdateRun {
  const reason = run.state === "waiting" ? "The update did not start. Try again." : "The update stopped before it finished. Start it again.";
  const steps = run.steps.map((step) => (step.state === "working" ? { ...step, state: "failed" as const } : step));
  return { ...run, state: "failed", reason, steps };
}

export function shownRun(brain: string, now = Date.now()): UpdateRun | null {
  const run = savedRun(brain);
  if (!run || !isActive(run)) return run;
  const starting = run.state === "waiting" && now - Date.parse(run.made) < START_MS;
  return starting || isRunning(brain) ? run : stopped(run);
}
