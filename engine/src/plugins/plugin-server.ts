import { join } from "node:path";
import { configDir, envFileValue } from "../core/home.ts";
import type { PluginManifest, SetupField } from "./plugins.ts";

const LOOPBACK = new Set(["127.0.0.1", "localhost", "[::1]"]);

function outsideEnvPath(): string {
  return process.env.BRAIN_OUTSIDE_ENV || join(configDir(), "outside.env");
}

export function outsideValue(name: string, key: string): string | undefined {
  const envKey = `${name.toUpperCase().replace(/-/g, "_")}_${key}`;
  return envFileValue(outsideEnvPath(), envKey)?.trim() || undefined;
}

export function safeServer(raw: string | undefined): string | undefined {
  try {
    const url = new URL(raw ?? "");
    const isLocal = url.protocol === "http:" && LOOPBACK.has(url.hostname);
    return url.protocol === "https:" || isLocal ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export const oauthField = (manifest: PluginManifest): SetupField | undefined =>
  manifest.setup.find((field) => field.kind === "oauth");

export function mcpServer(name: string, field: SetupField | undefined): string | undefined {
  if (field?.kind !== "oauth") return undefined;
  return safeServer(outsideValue(name, "MCP_URL") ?? field.server);
}
