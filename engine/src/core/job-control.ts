import { spawnSync } from "node:child_process";
import { configValue } from "./home.ts";

export interface JobResult {
  ok: boolean;
  out: string;
}

export type RunCommand = (cmd: string, args: string[]) => JobResult;

export const UPDATE_JOB = "com.brain.update";

const JOB_NAMES: Record<string, string> = {
  "com.brain.serve": "serve",
  "com.brain.tunnel": "tunnel",
  "com.brain.pull": "pull",
  "com.brain.daily": "daily",
};
const DONE: JobResult = { ok: true, out: "" };
const LONGEST_STOP_MS = 90_000;

const runCommand: RunCommand = (cmd, args) => {
  const proc = spawnSync(cmd, args, { encoding: "utf8", timeout: LONGEST_STOP_MS });
  return { ok: proc.status === 0, out: `${proc.stdout ?? ""}${proc.stderr ?? ""}`.trim() };
};

const ownerScript = () => configValue("BRAIN_JOB_CONTROL");

const labelOf = (args: string[]) => (args.at(-1) ?? "").split("/").pop()!.replace(/\.plist$/, "");

const LAUNCHD_PID = 1;
const hasServeJobName = () => process.env.XPC_SERVICE_NAME === "com.brain.serve";

export const runsInBackground = () => hasServeJobName() || process.env.BRAIN_BACKGROUND === "1";

export const launchdRunsServer = () => hasServeJobName() && process.ppid === LAUNCHD_PID;

export function scriptRunsJob(label: string, run: RunCommand = runCommand, script = ownerScript()): boolean {
  const name = JOB_NAMES[label];
  if (!script || !name) return false;
  const jobs = run(script, ["jobs"]);
  return !jobs.ok || jobs.out.split(/\s+/).includes(name);
}

function jobState(answer: JobResult): JobResult {
  const state = answer.ok && answer.out ? answer.out : "unknown";
  return { ok: state !== "off", out: `state = ${state}` };
}

export function controlJob(args: string[], run: RunCommand = runCommand, script = ownerScript()): JobResult {
  const launchctl = () => run("launchctl", args);
  const label = labelOf(args);
  if (!script || !scriptRunsJob(label, run, script)) return launchctl();
  const ask = (verb: string) => run(script, [verb, JOB_NAMES[label]]);
  switch (args[0]) {
    case "print": {
      const inLaunchd = launchctl();
      return inLaunchd.ok ? inLaunchd : jobState(ask("state"));
    }
    case "bootstrap":
      return ask("start");
    case "bootout":
      launchctl();
      return ask("stop");
    case "disable":
      launchctl();
      return DONE;
    case "enable":
      return DONE;
    default:
      return launchctl();
  }
}
