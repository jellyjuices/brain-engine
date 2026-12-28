import { spawnSync } from "node:child_process";
import { dirname } from "node:path";
import { DEFAULT_PORT } from "../interface/server-auth.ts";
import { configValue } from "./home.ts";

export interface RunOptions {
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  minutes?: number;
}

export interface UpdateSystem {
  node: string;
  fetch: typeof fetch;
  run(cmd: string, args: string[], options?: RunOptions): { ok: boolean; out: string };
  servedVersion(): Promise<string | undefined>;
  sleep(ms: number): Promise<void>;
}

export class UpdateError extends Error {}

const OUTPUT_LIMIT = 64 * 1024 * 1024;
const NO_ROOM = /ENOSPC|EDQUOT|no space left/i;

export function updateError(err: unknown, otherwise: string): UpdateError {
  if (err instanceof UpdateError) return err;
  if (NO_ROOM.test(String(err))) return new UpdateError("There is no room left on the home server. Free some space, then try again.", { cause: err });
  return new UpdateError(otherwise, { cause: err });
}

const run: UpdateSystem["run"] = (cmd, args, { cwd, env = process.env, minutes = 5 } = {}) => {
  const PATH = `${dirname(nodePath())}:${env.PATH ?? "/usr/bin:/bin"}`;
  const child = spawnSync(cmd, args, { cwd, env: { ...env, PATH }, encoding: "utf8", timeout: minutes * 60_000, maxBuffer: OUTPUT_LIMIT, stdio: ["ignore", "pipe", "pipe"] });
  return { ok: child.status === 0, out: [child.stdout, child.stderr, child.error?.message].filter(Boolean).join("\n") };
};

const nodePath = () => configValue("NODE") || process.execPath;

async function servedVersion(): Promise<string | undefined> {
  try {
    const res = await fetch(`http://127.0.0.1:${DEFAULT_PORT}/api/health`, { signal: AbortSignal.timeout(2000) });
    return res.ok ? ((await res.json()) as { version?: string }).version : undefined;
  } catch {
    return undefined;
  }
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export const realSystem = (): UpdateSystem => ({ node: nodePath(), fetch, run, servedVersion, sleep });
