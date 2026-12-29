import { createHash } from "node:crypto";
import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { configDir, configValue, envFileValue } from "../core/home.ts";
import { stableEngine } from "../core/engine.ts";
import { writePrivate } from "../core/private-file.ts";
import { loadPlugins, type PluginManifest, type PluginSaved, readPluginSaved } from "./plugins.ts";

function startSaved(): Record<string, PluginSaved> {
  const result: Record<string, PluginSaved> = {};
  const webEnv = join(configDir(), "web.env");
  const appHost = envFileValue(webEnv, "APP_HOST");
  const calToken = envFileValue(webEnv, "CAL_TOKEN");
  if (appHost && calToken && calToken.length >= 32) {
    result.calendar = { on: true, setup: {} };
  }
  const brainUrl = configValue("BRAIN_URL");
  if (brainUrl) {
    result.hex = { on: true, setup: { brain_url: brainUrl } };
  }
  return result;
}

export function savedPlugins(): Record<string, PluginSaved> {
  return { ...startSaved(), ...readPluginSaved() };
}

const KEY_NAME = /^[\w-]+$/;

export function keyFile(name: string, key: string): string | undefined {
  return KEY_NAME.test(key) ? join(configDir(), `plugin-${name}-${key}`) : undefined;
}

export function keySaved(name: string, key: string): boolean {
  const file = keyFile(name, key);
  return !!file && existsSync(file);
}

export function saveKey(file: string, value: string): void {
  if (value) writePrivate(file, value);
  else rmSync(file, { force: true });
}

export const copyHash = (value: string) => createHash("sha256").update(value).digest("hex");

export function lineChanged(name: string, key: string, saved: PluginSaved): boolean {
  const copied = saved.copied?.[key];
  const value = copyValue(name, key, saved);
  return !!copied && !!value && copied !== copyHash(value);
}

export function copyValue(
  name: string,
  key: string,
  saved: PluginSaved | undefined,
): string | undefined {
  if (name === "calendar" && key === "feed_url") {
    const webEnv = join(configDir(), "web.env");
    const appHost = envFileValue(webEnv, "APP_HOST");
    const calToken = envFileValue(webEnv, "CAL_TOKEN");
    if (appHost && calToken && calToken.length >= 32) {
      return `https://${appHost}/cal/${calToken}.ics`;
    }
    return undefined;
  }
  const manifest = loadPlugins().find((m) => m.name === name);
  const line = manifest?.setup.find((f) => f.key === key && f.kind === "copy")?.line;
  return manifest && line ? filledLine(manifest, line, saved) : undefined;
}

const SLOT = /\{([\w-]+)\}/g;

function filledLine(
  manifest: PluginManifest,
  line: string,
  saved: PluginSaved | undefined,
): string | undefined {
  const values: Record<string, string | undefined> = {
    ...saved?.setup,
    engine: stableEngine(),
    folder: manifest.folder,
  };
  const missing = [...line.matchAll(SLOT)].some(([, slot]) => !values[slot!]?.trim());
  return missing ? undefined : line.replace(SLOT, (_, slot: string) => values[slot]!.trim());
}
