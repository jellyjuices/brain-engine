import { spawnSync } from "node:child_process";
import { configValue } from "./home.ts";

export interface JobResult {
  ok: boolean;
  out: string;
}

export type RunCommand = (cmd: string, args: string[]) => JobResult;

const PITCHFORK_NAMES: Record<string, string> = {
  "com.brain.serve": "brain-serve",
  "com.brain.tunnel": "brain-tunnel",
  "com.brain.pull": "brain-pull",
};
const ON_A_SCHEDULE = new Set(["brain-pull"]);
const NOT_LOADED = new Set(["stopped", "available"]);

interface Daemon {
  id: string;
  status: string;
  disabled: boolean;
  pid: number | null;
}

const runCommand: RunCommand = (cmd, args) => {
  const proc = spawnSync(cmd, args, { encoding: "utf8" });
  return { ok: proc.status === 0, out: `${proc.stdout ?? ""}${proc.stderr ?? ""}`.trim() };
};

const labelOf = (args: string[]) => (args.at(-1) ?? "").split("/").pop()!.replace(/\.plist$/, "");

function findDaemon(name: string, result: JobResult): Daemon | undefined {
  try {
    return (JSON.parse(result.out) as Daemon[]).find((d) => d.id === `global/${name}`);
  } catch {
    return undefined;
  }
}

function printJob(name: string, result: JobResult): JobResult {
  const daemon = findDaemon(name, result);
  if (!daemon) return { ok: true, out: `state = unknown. Pitchfork does not know ${name}.` };
  if (daemon.pid) return { ok: true, out: "state = running" };
  const waits = !daemon.disabled && (ON_A_SCHEDULE.has(name) || !NOT_LOADED.has(daemon.status));
  return { ok: waits, out: `state = ${daemon.disabled ? "disabled" : daemon.status}` };
}

function all(...results: JobResult[]): JobResult {
  return { ok: results.every((r) => r.ok), out: results.map((r) => r.out).filter(Boolean).join("\n") };
}

export function controlJob(args: string[], run: RunCommand = runCommand, pitchfork = configValue("BRAIN_PITCHFORK")): JobResult {
  const launchctl = () => run("launchctl", args);
  const name = PITCHFORK_NAMES[labelOf(args)];
  if (!pitchfork || !name) return launchctl();
  const tell = (verb: string) => run(pitchfork, [verb, name]);
  switch (args[0]) {
    case "print": {
      const old = launchctl();
      return old.ok ? old : printJob(name, run(pitchfork, ["list", "--json"]));
    }
    case "bootstrap":
      return all(tell("enable"), tell("start"));
    case "bootout":
      launchctl();
      return ON_A_SCHEDULE.has(name) ? all(tell("disable"), tell("stop")) : tell("stop");
    case "disable":
      launchctl();
      return tell("disable");
    case "enable":
      return tell("enable");
    default:
      return launchctl();
  }
}
