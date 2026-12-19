import { join } from "node:path";
import { configDir, configValue, envFileValue } from "../core/home.ts";
import { loadPlugins, type PluginSaved, readPluginSaved } from "./plugins.ts";

const ENGINE_ROOT = join(import.meta.dirname, "..", "..", "..");

export function startSaved(): Record<string, PluginSaved> {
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
      return `BRAIN_URL=${brainUrl} bash ${ENGINE_ROOT}/ops/scripts/hex-to-brain.sh`;
    }
    return undefined;
  }
  return undefined;
}
