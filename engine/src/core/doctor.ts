import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type EngineSource, engineSource } from "./engine.ts";
import { brainHome, configDir, configValue, webEnvPath } from "./home.ts";
import { controlJob, UPDATE_JOB } from "./job-control.ts";
import { type Privacy, privacyPath, readPrivacy } from "./privacy.ts";
import { savedHelperConfig } from "../helper/config.ts";
import { readRelayConfig, relayEnvPath } from "../capture/pull.ts";
import { voiceReady } from "../voice/transcribe.ts";
import { DEFAULT_PORT } from "../interface/server-auth.ts";
import { pluginParts } from "../plugins/plugin-state.ts";

export type PartState = "set" | "not set" | "broken";

export interface Part {
  name: string;
  state: PartState;
  required: boolean;
  detail?: string;
  fix?: string;
}

export interface RunResult {
  ok: boolean;
  out: string;
}

export interface Runner {
  run(cmd: string, args: string[]): RunResult;
  health(url: string): Promise<boolean>;
}

type Check = (runner: Runner) => Part | Promise<Part>;

const MIN_NODE: [number, number] = [22, 18];
const ENV_KEYS = ["NODE", "BRAIN_HOME", "BRAIN_ENGINE"];
const WEB_KEYS = ["APP_HOST", "MAC_HOST", "D1_ID"];
const JOBS = ["com.brain.daily", "com.brain.serve", "com.brain.pull", "com.brain.tunnel"];
const SETUP_FIX = "Run ops/setup.sh in the brain engine.";
const PHONE_DOC = "See docs/phone-setup.md.";

const set = (name: string, required: boolean, detail?: string): Part => ({ name, state: "set", required, detail });
const notSet = (name: string, required: boolean, fix: string, detail?: string): Part => ({ name, state: "not set", required, fix, detail });
const broken = (name: string, required: boolean, fix: string, detail?: string): Part => ({ name, state: "broken", required, fix, detail });

export function checkNode(version: string): Part {
  const [major, minor] = version.replace(/^v/, "").split(".").map(Number);
  const ok = major > MIN_NODE[0] || (major === MIN_NODE[0] && minor >= MIN_NODE[1]);
  if (ok) return set("Node", true, version);
  return broken("Node", true, `Install Node ${MIN_NODE.join(".")} or newer: brew install node`, version);
}

function checkGit(result: RunResult): Part {
  if (result.ok) return set("git", true, result.out.trim());
  return notSet("git", true, "Install git: xcode-select --install");
}

function checkEnv(values: Record<string, string | undefined>): Part {
  const missing = ENV_KEYS.filter((key) => !values[key]);
  if (missing.length === 0) return set("env", true);
  if (missing.length === ENV_KEYS.length) return notSet("env", true, SETUP_FIX);
  return broken("env", true, SETUP_FIX, `missing ${missing.join(", ")}`);
}

function checkFolder(home: string | undefined, exists: (path: string) => boolean): Part {
  if (!home) return notSet("brain folder", true, SETUP_FIX);
  if (!exists(home)) return broken("brain folder", true, SETUP_FIX, `${home} is missing`);
  if (!exists(join(home, ".schema"))) return broken("brain folder", true, SETUP_FIX, `${home} has no .schema`);
  return set("brain folder", true, home);
}

async function checkServe(runner: Runner, url = `http://127.0.0.1:${DEFAULT_PORT}/api/health`): Promise<Part> {
  if (await runner.health(url)) return set("brain serve", true, url);
  return broken("brain serve", true, "Start it: brain serve", `no answer on ${url}`);
}

function checkJob(label: string, result: RunResult): Part {
  if (result.ok) return set(`job ${label}`, false, "loaded");
  return notSet(`job ${label}`, false, `${SETUP_FIX} It loads ${label}.`);
}

export function checkUpdateJob(source: EngineSource, result: RunResult): Part {
  const part = checkJob(UPDATE_JOB, result);
  if (result.ok || source === "release") return part;
  return { ...part, fix: undefined, detail: "not needed: this engine is a git checkout" };
}

function checkSwiftBar(result: RunResult, exists: (path: string) => boolean): Part {
  const dir = result.out.trim();
  if (!result.ok || !dir) return notSet("SwiftBar", false, "brew install --cask swiftbar, then run ops/setup.sh again.");
  if (!exists(join(dir, "brain.5m.sh"))) return notSet("SwiftBar", false, SETUP_FIX, "plugin not linked");
  return set("SwiftBar", false, dir);
}

function checkHelper(rawUrl: string | undefined, valid: boolean): Part {
  if (valid) return set("home helper", false);
  if (!rawUrl) return notSet("home helper", false, `${SETUP_FIX} It asks about the home helper.`);
  return broken("home helper", false, "Set BRAIN_HELPER_URL to an address on this home server, like http://127.0.0.1:8080.");
}

function checkPrivacy({ ai, broken: unreadable }: Privacy): Part {
  if (unreadable) return broken("AI", false, `Correct the JSON in ${privacyPath()}, then make sure that you can read the file.`, "off, because privacy.json cannot be read");
  return set("AI", false, ai ? "on" : "off");
}

function checkRelay(fileExists: boolean, valid: boolean): Part {
  if (valid) return set("relay", false);
  if (!fileExists) return notSet("relay", false, PHONE_DOC);
  return broken("relay", false, `Set RELAY_URL and RELAY_TOKEN in relay.env. ${PHONE_DOC}`);
}

function checkTunnel(cloudflared: RunResult, configExists: boolean): Part {
  if (!cloudflared.ok) return notSet("tunnel", false, `brew install cloudflared. ${PHONE_DOC}`);
  if (!configExists) return notSet("tunnel", false, `Add cloudflared.yml. ${PHONE_DOC}`);
  return set("tunnel", false);
}

function checkConfig(dir: string, home: string | undefined): Part {
  if (process.env.BRAIN_CONFIG || (home && dir === join(home, ".config"))) return set("config folder", false, dir);
  return notSet("config folder", false, "Move it into the brain: brain migrate config --write", dir);
}

function checkWebEnv(values: Record<string, string> | null): Part {
  if (!values) return notSet("web.env", false, `Copy ops/config/web.env.example. ${PHONE_DOC}`);
  const missing = WEB_KEYS.filter((key) => !values[key]);
  if (missing.length === 0) return set("web.env", false);
  return broken("web.env", false, `Fill ${missing.join(", ")} in web.env.`, `missing ${missing.join(", ")}`);
}

function checkVoice(ready: boolean): Part {
  if (ready) return set("voice", false);
  return notSet("voice", false, "Set BRAIN_WHISPER_BIN and BRAIN_WHISPER_MODEL in env.");
}

function readKeys(path: string): Record<string, string> | null {
  if (!existsSync(path)) return null;
  const values: Record<string, string> = {};
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const match = line.match(/^\s*(?:export\s+)?([A-Z0-9_]+)=(.*)$/);
    if (match) values[match[1]] = match[2].trim().replace(/^(['"])(.*)\1$/, "$2");
  }
  return values;
}

const printJob = (runner: Runner, label: string) => runner.run("launchctl", ["print", `gui/${process.getuid?.() ?? 0}/${label}`]);

function folderPath(): string | undefined {
  try {
    return brainHome();
  } catch {
    return undefined;
  }
}

const CHECKS: Check[] = [
  () => checkNode(process.versions.node),
  (runner) => checkGit(runner.run("git", ["--version"])),
  () => checkEnv(Object.fromEntries(ENV_KEYS.map((key) => [key, configValue(key)]))),
  () => checkFolder(folderPath(), existsSync),
  (runner) => checkServe(runner),
  ...JOBS.map((label): Check => (runner) => checkJob(label, printJob(runner, label))),
  (runner) => checkUpdateJob(engineSource(), printJob(runner, UPDATE_JOB)),
  (runner) => checkSwiftBar(runner.run("defaults", ["read", "com.ameba.SwiftBar", "PluginDirectory"]), existsSync),
  () => checkHelper(configValue("BRAIN_HELPER_URL")?.trim(), savedHelperConfig() !== null),
  () => checkPrivacy(readPrivacy()),
  () => checkRelay(existsSync(relayEnvPath()), readRelayConfig() !== null),
  (runner) => checkTunnel(runner.run("cloudflared", ["--version"]), existsSync(join(configDir(), "cloudflared.yml"))),
  () => checkConfig(configDir(), folderPath()),
  () => checkWebEnv(readKeys(webEnvPath())),
  () => checkVoice(voiceReady()),
];

export async function runDoctor(runner: Runner): Promise<Part[]> {
  const parts: Part[] = [];
  for (const check of CHECKS) parts.push(await check(runner));
  parts.push(...pluginParts());
  return parts;
}

const doctorFailed = (parts: Part[]) => parts.some((part) => part.required && part.state !== "set");

function doctorReport(parts: Part[]): string {
  const width = Math.max(...parts.map((part) => part.name.length));
  const lines = parts.flatMap((part) => {
    const tag = part.required ? "" : " (optional)";
    const head = `${part.state.padEnd(8)} ${part.name.padEnd(width)}${part.detail ? `  ${part.detail}` : ""}${tag}`.trimEnd();
    return part.fix ? [head, `${" ".repeat(9)}Fix: ${part.fix}`] : [head];
  });
  return `${lines.join("\n")}\n`;
}

const SYSTEM_RUNNER: Runner = {
  run(cmd, args) {
    if (cmd === "launchctl") return controlJob(args);
    const result = spawnSync(cmd, args, { encoding: "utf8", timeout: 5000 });
    return { ok: result.status === 0, out: result.stdout ?? "" };
  },
  async health(url) {
    try {
      return (await fetch(url, { signal: AbortSignal.timeout(3000) })).ok;
    } catch {
      return false;
    }
  },
};

export async function doctorCommand(runner: Runner = SYSTEM_RUNNER, write: (text: string) => void = (text) => process.stdout.write(text)): Promise<number> {
  const parts = await runDoctor(runner);
  write(doctorReport(parts));
  return doctorFailed(parts) ? 1 : 0;
}
