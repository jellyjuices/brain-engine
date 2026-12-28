import { createHash } from "node:crypto";
import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { configDir, configValue, envFileValue } from "../core/home.ts";
import { stableEngine } from "../core/engine.ts";
import { writePrivate } from "../core/private-file.ts";
import { loadPlugins, type PluginSaved, readPluginSaved } from "./plugins.ts";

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
  if (name === "hex" && key === "script_line") {
    const brainUrl = saved?.setup?.brain_url;
    if (brainUrl) {
      return `BRAIN_URL=${brainUrl} bash ${stableEngine()}/ops/scripts/hex-to-brain.sh`;
    }
    return undefined;
  }
  return undefined;
}
