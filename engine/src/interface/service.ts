import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { controlJob, scriptRunsJob } from "../core/job-control.ts";

const JOBS = ["com.brain.serve", "com.brain.tunnel"] as const;
const STOP_TRIES = 120;
const IDLE_TRIES = 480;

export type Run = (args: string[]) => { ok: boolean; out: string };

const launchctl: Run = (args) => controlJob(args);

export interface ServiceDeps {
  run?: Run;
  uid?: number;
  agentsDir?: string;
  isScripted?: (label: string) => boolean;
  sleep?: (ms: number) => Promise<void>;
  health?: () => Promise<boolean>;
}

const thisUser = () => process.getuid?.() ?? 501;

const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

async function serverAnswers(): Promise<boolean> {
  try {
    return (await fetch("http://127.0.0.1:8787/api/health", { signal: AbortSignal.timeout(1000) })).ok;
  } catch {
    return false;
  }
}

function deps(d: ServiceDeps) {
  return {
    run: d.run ?? launchctl,
    uid: d.uid ?? thisUser(),
    agentsDir: d.agentsDir ?? join(homedir(), "Library", "LaunchAgents"),
    isScripted: d.isScripted ?? (d.agentsDir ? () => false : (label: string) => scriptRunsJob(label)),
    sleep: d.sleep ?? pause,
    health: d.health ?? serverAnswers,
  };
}

async function waitFor(check: () => boolean | Promise<boolean>, sleep: (ms: number) => Promise<void>, tries = 20): Promise<boolean> {
  for (let i = 0; i < tries; i++) {
    if (await check()) return true;
    await sleep(250);
  }
  return false;
}

export interface ServiceResult {
  ok: boolean;
  lines: string[];
}

const isSurelyOn = ({ ok, out }: ReturnType<Run>) => ok && !/^\s*state = unknown$/m.test(out);

export async function startService(d: ServiceDeps = {}): Promise<ServiceResult> {
  const { run, uid, agentsDir, sleep, health } = deps(d);
  const lines: string[] = [];
  const present = JOBS.filter((j) => isInstalled(j, d));
  if (!present.includes("com.brain.serve")) return { ok: false, lines: ["Device access is not set up yet. Run setup.sh in the brain engine first."] };

  for (const job of present) {
    const target = `gui/${uid}/${job}`;
    run(["enable", target]);
    if (isSurelyOn(run(["print", target]))) continue;
    const loaded = run(["bootstrap", `gui/${uid}`, join(agentsDir, `${job}.plist`)]);
    if (!loaded.ok) lines.push(`Could not start ${job}: ${loaded.out}`);
  }
  if (!present.includes("com.brain.tunnel")) lines.push("The tunnel is not set up, so only the home server can reach it. See resources/phone-setup.md.");

  const up = await waitFor(health, sleep);
  lines.unshift(up ? "Device access is on." : "Started, but the server does not answer yet. Check ~/Library/Logs/brain/serve.log.");
  return { ok: up && lines.length === 1, lines };
}

export async function unloadJob(job: string, d: ServiceDeps = {}): Promise<boolean> {
  const { run, uid, sleep } = deps(d);
  const target = `gui/${uid}/${job}`;
  run(["bootout", target]);
  return waitFor(() => !run(["print", target]).ok, sleep, STOP_TRIES);
}

export async function waitForIdle(job: string, d: ServiceDeps = {}): Promise<boolean> {
  const { run, uid, sleep } = deps(d);
  return waitFor(() => !/^\s*state = running$/m.test(run(["print", `gui/${uid}/${job}`]).out), sleep, IDLE_TRIES);
}

export const jobFile = (job: string, d: ServiceDeps) => join(deps(d).agentsDir, `${job}.plist`);

export const isInstalled = (job: string, d: ServiceDeps = {}) => deps(d).isScripted(job) || existsSync(jobFile(job, d));

export const hasJobFile = (job: string, d: ServiceDeps) => !deps(d).isScripted(job) && existsSync(jobFile(job, d));

export async function loadJob(job: string, d: ServiceDeps = {}): Promise<boolean> {
  const { run, uid, sleep } = deps(d);
  const plist = jobFile(job, d);
  return waitFor(() => isSurelyOn(run(["print", `gui/${uid}/${job}`])) || run(["bootstrap", `gui/${uid}`, plist]).ok, sleep);
}

export async function stopService(d: ServiceDeps = {}): Promise<ServiceResult> {
  const { run, uid, sleep } = deps(d);
  for (const job of JOBS) {
    const target = `gui/${uid}/${job}`;
    run(["bootout", target]);
    run(["disable", target]);
  }
  const gone = await waitFor(() => JOBS.every((j) => !run(["print", `gui/${uid}/${j}`]).ok), sleep);
  return gone
    ? { ok: true, lines: ["Device access is off. Adds from your devices wait until you run brain serve."] }
    : { ok: false, lines: ["Device access is still stopping. Run brain kill again in a moment."] };
}
