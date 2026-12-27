import { execFile } from "node:child_process";
import { join } from "node:path";
import { ENGINE_ROOT } from "../core/engine.ts";

const MAX_OUTPUT = 16 * 1024 * 1024;
const NETWORK_LIMIT_MS = 5_000;
const CLOUDFLARE = "https://dash.cloudflare.com";
const WRANGLER = join(ENGINE_ROOT, "node_modules", "wrangler", "bin", "wrangler.js");
const AGENT_CHECK = join(ENGINE_ROOT, "ops", "scripts", "refuse-under-agent.mjs");

export interface CommandResult {
  ok: boolean;
  out: string;
  err: string;
}

export interface OnlineOutside {
  fetch: typeof fetch;
  run(cmd: string, args: string[], limitMs: number): Promise<CommandResult>;
  log(text: string): void;
}

export const ONLINE_OUTSIDE: OnlineOutside = {
  fetch: (...args) => fetch(...args),
  run: (cmd, args, limitMs) =>
    new Promise((resolve) => {
      const child = execFile(cmd, args, { cwd: join(ENGINE_ROOT, "worker"), encoding: "utf8", timeout: limitMs, maxBuffer: MAX_OUTPUT }, (error, out, err) => {
        process.off("exit", stop);
        resolve({ ok: !error, out, err: err || (error?.message ?? "") });
      });
      const stop = () => void child.kill();
      process.once("exit", stop);
      child.stdin?.end();
    }),
  log: (text) => console.error(text),
};

export const wrangler = (args: string[], limitMs: number) => ONLINE_OUTSIDE.run(process.execPath, [WRANGLER, ...args], limitMs);

export async function runsUnderAgent(): Promise<boolean> {
  return !(await ONLINE_OUTSIDE.run(process.execPath, [AGENT_CHECK], NETWORK_LIMIT_MS)).ok;
}

export async function hasNetwork(): Promise<boolean> {
  try {
    await ONLINE_OUTSIDE.fetch(CLOUDFLARE, { method: "HEAD", redirect: "manual", signal: AbortSignal.timeout(NETWORK_LIMIT_MS) });
    return true;
  } catch {
    return false;
  }
}
