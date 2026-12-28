import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { writeAtomic } from "../core/files.ts";
import { configDir } from "../core/home.ts";

export type SetupKind = "text" | "secret" | "copy" | "choice";

export interface SetupField {
  key: string;
  label: string;
  kind: SetupKind;
  help: string;
  value?: string;
  shell?: boolean;
}

export type ConfigFile = "env" | "web.env";

interface ConfigItem {
  key: string;
  file: ConfigFile;
  min?: number;
  starts?: boolean;
}

export interface PluginManifest {
  name: string;
  title: string;
  does: string;
  setup: SetupField[];
  config?: ConfigItem[];
  state: string;
  version: number;
}

const VALID_KINDS = new Set(["text", "secret", "copy", "choice"]);
const CONFIG_FILES = new Set<unknown>(["env", "web.env"]);
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function checkSetupField(field: unknown): void {
  if (!isObject(field)) {
    throw new Error('plugin.json "setup" items must be objects.');
  }
  for (const k of ["key", "label", "kind", "help"]) {
    if (typeof field[k] !== "string") {
      throw new Error(`plugin.json "setup" item needs "${k}".`);
    }
  }
  const kind = field.kind as SetupKind;
  if (!VALID_KINDS.has(kind)) {
    throw new Error(`plugin.json "setup" kind must be text, secret, copy or choice.`);
  }
  if (field.value !== undefined && typeof field.value !== "string") {
    throw new Error('plugin.json "setup" value must be a string.');
  }
}

function checkConfig(config: unknown): ConfigItem[] {
  if (config === undefined) return [];
  const good = (item: unknown) =>
    isObject(item) && typeof item.key === "string" && CONFIG_FILES.has(item.file);
  if (!Array.isArray(config) || !config.every(good)) {
    throw new Error('plugin.json "config" items need "key", and "file" as env or web.env.');
  }
  return config as ConfigItem[];
}

export function checkManifest(raw: unknown): PluginManifest {
  if (!isObject(raw)) {
    throw new Error("plugin.json needs a JSON object.");
  }
  const obj = raw;
  const fields = ["name", "title", "does", "state"] as const;
  for (const f of fields) {
    if (!(f in obj) || typeof obj[f] !== "string") {
      throw new Error(`plugin.json needs "${f}".`);
    }
  }
  if (!("version" in obj) || typeof obj.version !== "number") {
    throw new Error('plugin.json needs "version".');
  }
  if (!("setup" in obj) || !Array.isArray(obj.setup)) {
    throw new Error('plugin.json needs "setup".');
  }
  for (const item of obj.setup) {
    checkSetupField(item);
  }
  const name = obj.name as string;
  if (!KEBAB.test(name)) {
    throw new Error(`plugin.json "name" must be kebab-case.`);
  }
  return {
    name,
    title: obj.title as string,
    does: obj.does as string,
    setup: obj.setup as SetupField[],
    config: checkConfig(obj.config),
    state: obj.state as string,
    version: obj.version as number,
  };
}

function tryLoadOne(dir: string, seen: Map<string, PluginManifest>): void {
  if (!existsSync(dir)) return;
  const entries = readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const pj = join(dir, entry.name, "plugin.json");
    if (!existsSync(pj)) continue;
    try {
      const manifest = checkManifest(JSON.parse(readFileSync(pj, "utf8")));
      if (manifest.name === entry.name && !seen.has(manifest.name)) seen.set(manifest.name, manifest);
    } catch {
      continue;
    }
  }
}

export function pluginDirs(): string[] {
  return [import.meta.dirname, join(configDir(), "plugins")];
}

export function loadPlugins(dirs = pluginDirs()): PluginManifest[] {
  const seen = new Map<string, PluginManifest>();
  for (const dir of dirs) {
    tryLoadOne(dir, seen);
  }
  return Array.from(seen.values()).sort((a, b) => (a.name < b.name ? -1 : 1));
}

export interface PluginSaved {
  on: boolean;
  setup: Record<string, string>;
}

export function readPluginSaved(): Record<string, PluginSaved> {
  const file = join(configDir(), "plugins.json");
  if (!existsSync(file)) return {};
  try {
    return JSON.parse(readFileSync(file, "utf8")) as Record<string, PluginSaved>;
  } catch {
    return {};
  }
}

export function writePluginSaved(all: Record<string, PluginSaved>): void {
  writeAtomic(join(configDir(), "plugins.json"), `${JSON.stringify(all, null, 2)}\n`);
}
