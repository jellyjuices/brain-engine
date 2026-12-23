import { spawnSync } from "node:child_process";
import { appendFileSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { RunResult } from "../core/doctor.ts";
import { controlJob } from "../core/job-control.ts";

const MAX_OUTPUT = 64 * 1024 * 1024;

export interface RunOptions {
  cwd?: string;
  env?: Record<string, string>;
  minutes?: number;
}

export interface Outside {
  fetch: typeof fetch;
  run(cmd: string, args: string[], opts?: RunOptions): RunResult;
  sleep(ms: number): Promise<void>;
  log(text: string): void;
}

export class UpdateError extends Error {}

export const OUTSIDE: Outside = {
  fetch: (...args) => fetch(...args),
  run(cmd, args, { cwd, env, minutes = 2 } = {}) {
    if (cmd === "launchctl") return controlJob(args);
    const done = spawnSync(cmd, args, { cwd, env: { ...process.env, ...env }, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: minutes * 60_000, maxBuffer: MAX_OUTPUT });
    return { ok: done.status === 0, out: `${done.stdout ?? ""}${done.stderr ?? ""}${done.error ? `\n${done.error.message}` : ""}` };
  },
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  log(text) {
    const folder = join(homedir(), "Library", "Logs", "brain");
    mkdirSync(folder, { recursive: true });
    appendFileSync(join(folder, "update.log"), `${new Date().toISOString()} ${text.trim()}\n`);
  },
};

export function must(outside: Outside, reason: string, cmd: string, args: string[], opts?: RunOptions): string {
  const done = outside.run(cmd, args, opts);
  if (done.ok) return done.out;
  outside.log(`${[cmd, ...args].join(" ")} failed\n${done.out}`);
  throw new UpdateError(reason);
}
