import { existsSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { ENGINE_ROOT, releaseBase } from "../core/engine.ts";
import { readUpdate, updatesFrom } from "../core/updates.ts";
import type { UpdateRun, UpdateState, UpdateStep } from "../interface/api-types-update.ts";
import { OUTSIDE, type Outside, UpdateError } from "./outside.ts";
import { saveRun } from "./run-state.ts";

const SETUP = "Run ops/setup.sh on the home server.";
const UNKNOWN = "Something went wrong. The update log on the home server has the details.";

export interface JobOptions {
  outside?: Outside;
  engine?: string;
  agentsDir?: string;
}

export interface Job {
  root: string;
  to: string;
  engine: string;
  outside: Outside;
  agentsDir?: string;
}

export interface Release {
  base: string;
  repo: string;
}

export function makeJob(root: string, to: string, opts: JobOptions = {}): Job {
  return { root, to, engine: opts.engine ?? ENGINE_ROOT, outside: opts.outside ?? OUTSIDE, agentsDir: opts.agentsDir };
}

function inUse(base: string, engine: string): boolean {
  const current = join(base, "current");
  return existsSync(current) && realpathSync(current) === realpathSync(engine);
}

export function mustBeRelease({ root, engine }: Pick<Job, "root" | "engine">): string {
  if (readUpdate(root, engine).source === "git") throw new UpdateError("This engine is a git checkout. Update it with git.");
  const base = releaseBase(engine);
  if (!base || !inUse(base, engine)) throw new UpdateError(`This engine cannot update itself yet. ${SETUP}`);
  return base;
}

export function mustBeReady(job: Job): Release {
  const base = mustBeRelease(job);
  const { latest, ready } = readUpdate(job.root, job.engine);
  if (job.to !== latest) throw new UpdateError("This is not the latest version. Check for updates again.");
  if (!ready) throw new UpdateError("This version is not newer than the one you have.");
  const repo = updatesFrom();
  if (!repo) throw new UpdateError(`No release address is set. ${SETUP}`);
  if (!existsSync(join(job.root, ".git"))) throw new UpdateError(`Your notes have no history to go back to. ${SETUP}`);
  return { base, repo };
}

export function reasonOf(err: unknown, outside: Outside): string {
  if (err instanceof UpdateError) return err.message;
  outside.log(err instanceof Error ? (err.stack ?? err.message) : String(err));
  return UNKNOWN;
}

export class Progress {
  readonly job: Job;
  private step: UpdateStep;
  private passed: UpdateStep[] = [];

  constructor(job: Job, first: UpdateStep) {
    this.job = job;
    this.step = first;
  }

  private save(state: UpdateState): void {
    saveRun(this.job.root, { to: this.job.to, step: this.step, state, passed: this.passed });
  }

  async run<T>(step: UpdateStep, work: () => T | Promise<T>): Promise<T> {
    this.step = step;
    this.save("running");
    const result = await work();
    this.passed = [...this.passed, step];
    this.save("running");
    return result;
  }

  end(state: UpdateState, reason?: string): UpdateRun {
    const run: UpdateRun = { to: this.job.to, step: this.step, state, ...(reason && { reason }), finished: new Date().toISOString() };
    saveRun(this.job.root, { ...run, passed: this.passed });
    return run;
  }
}
