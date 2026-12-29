import { existsSync, lstatSync, readFileSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { writeAtomic } from "../core/files.ts";
import { configDir } from "../core/home.ts";

export type SetupKind = "text" | "secret" | "copy" | "choice" | "oauth";

const FIELD_TEXT = ["to", "caution", "server", "start", "line"] as const;
const PLUGIN_WORDS = ["reads", "changes", "needs", "connect", "now", "stops", "safe"] as const;
const ICON_LIMIT = 10 * 1024;

export interface SetupField extends Partial<Record<(typeof FIELD_TEXT)[number], string>> {
  key: string;
  label: string;
  kind: SetupKind;
  help: string;
}

export type PluginWords = Partial<Record<(typeof PLUGIN_WORDS)[number], string>>;

export interface PluginManifest extends PluginWords {
  name: string;
  title: string;
  does: string;
  setup: SetupField[];
  state: string;
  version: number;
  icon?: string;
  svg?: string;
  folder?: string;
}

const VALID_KINDS = new Set(["text", "secret", "copy", "choice", "oauth"]);
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function optionalText<K extends string>(obj: Record<string, unknown>, keys: readonly K[]) {
  const found: Partial<Record<K, string>> = {};
  for (const key of keys) {
    const value = obj[key];
    if (value === undefined) continue;
    if (typeof value !== "string") throw new Error(`plugin.json "${key}" must be text.`);
    found[key] = value;
  }
  return found;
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
    throw new Error(`plugin.json "setup" kind must be text, secret, copy, choice or oauth.`);
  }
  optionalText(field, FIELD_TEXT);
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
    state: obj.state as string,
    version: obj.version as number,
    ...optionalText(obj, ["icon", ...PLUGIN_WORDS]),
  };
}

function iconText(folder: string, file: string): string | undefined {
  if (basename(file) !== file) return undefined;
  try {
    const path = join(folder, file);
    const stat = lstatSync(path);
    if (!stat.isFile() || stat.size > ICON_LIMIT) return undefined;
    const text = readFileSync(path, "utf8");
    return text.trimStart().startsWith("<") && text.includes("<svg") ? text : undefined;
  } catch {
    return undefined;
  }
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
      if (manifest.name !== entry.name || seen.has(manifest.name)) continue;
      const folder = join(dir, entry.name);
      const svg = manifest.icon ? iconText(folder, manifest.icon) : undefined;
      seen.set(manifest.name, { ...manifest, svg, folder });
    } catch {
      continue;
    }
  }
}

function pluginDirs(): string[] {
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
  copied?: Record<string, string>;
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
