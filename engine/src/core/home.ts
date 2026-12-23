import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export const POINTER_KEYS = ["NODE", "BRAIN_HOME", "BRAIN_ENGINE"] as const;

export function oldConfigDir(): string {
  return join(homedir(), ".config", "brain");
}

function pointerFile(): string {
  return join(expandHome(process.env.BRAIN_CONFIG || oldConfigDir()), "env");
}

export function configDir(): string {
  if (process.env.BRAIN_CONFIG) return expandHome(process.env.BRAIN_CONFIG);
  const home = brainHomeOrNone();
  const inBrain = home ? join(home, ".config") : undefined;
  return inBrain && existsSync(inBrain) ? inBrain : oldConfigDir();
}

export const webEnvPath = () => process.env.BRAIN_WEB_ENV || join(configDir(), "web.env");

export function configValue(key: string): string | undefined {
  return envFileValue(join(configDir(), "env"), key) ?? envFileValue(pointerFile(), key);
}

export function envFileValue(file: string, key: string): string | undefined {
  if (!existsSync(file)) return undefined;
  const line = readFileSync(file, "utf8")
    .split("\n")
    .find((l) => l.startsWith(`${key}=`));
  return line ? unquote(line.slice(key.length + 1).trim()) : undefined;
}

function brainHomeOrNone(): string | undefined {
  const home = process.env.BRAIN_HOME || envFileValue(pointerFile(), "BRAIN_HOME");
  return home ? expandHome(home) : undefined;
}

export function brainHome(): string {
  const home = brainHomeOrNone();
  if (!home) throw new Error("No brain folder set. Run setup.sh in the brain engine, or set BRAIN_HOME.");
  return home;
}

function expandHome(path: string): string {
  return path.startsWith("~") ? join(homedir(), path.slice(1)) : path;
}

function unquote(value: string): string {
  if (/^'.*'$/.test(value) || /^".*"$/.test(value)) return value.slice(1, -1);
  return value.replace(/\\(.)/g, "$1");
}
