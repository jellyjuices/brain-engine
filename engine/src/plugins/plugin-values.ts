import { join } from "node:path";
import { engineLayout } from "../core/engine-layout.ts";
import { configDir, configValue, envFileValue } from "../core/home.ts";
import {
  type ConfigFile,
  loadPlugins,
  type PluginManifest,
  type PluginSaved,
  readPluginSaved,
  writePluginSaved,
} from "./plugins.ts";

type Values = Record<string, string | undefined>;

const WORD = /\{(\w+)\}/g;
const PLAIN_SHELL = /^[\w@%+=:,./-]+$/;

const READERS: Record<ConfigFile, (key: string) => string | undefined> = {
  env: configValue,
  "web.env": (key) =>
    envFileValue(process.env.BRAIN_WEB_ENV || join(configDir(), "web.env"), key),
};

function configValues(manifest: PluginManifest): Values {
  const values: Values = {};
  for (const { key, file, min = 1 } of manifest.config ?? []) {
    const value = READERS[file](key);
    if (value && value.length >= min) values[key] = value;
  }
  return values;
}

function engineFolder(): string {
  const { kind, root } = engineLayout();
  return kind === "release" ? join(root, "current") : root;
}

const shellWord = (value: string) =>
  PLAIN_SHELL.test(value) ? value : `'${value.replaceAll("'", `'\\''`)}'`;

function fill(template: string, values: Values, shell = false): string | undefined {
  const words = [...template.matchAll(WORD)].map((match) => match[1]);
  if (words.some((word) => !values[word])) return undefined;
  return template.replace(WORD, (_, word: string) => {
    const value = values[word]!;
    return shell ? shellWord(value) : value;
  });
}

function startOf(manifest: PluginManifest): PluginSaved | undefined {
  const starters = (manifest.config ?? []).filter((item) => item.starts);
  const values = configValues(manifest);
  if (!starters.length || starters.some((item) => !values[item.key])) return undefined;
  const setup: Record<string, string> = {};
  for (const field of manifest.setup) {
    const value = field.kind === "text" && field.value && fill(field.value, values);
    if (value) setup[field.key] = value;
  }
  return { on: true, setup };
}

export function savedPlugins(): Record<string, PluginSaved> {
  const result: Record<string, PluginSaved> = {};
  for (const manifest of loadPlugins()) {
    const start = startOf(manifest);
    if (start) result[manifest.name] = start;
  }
  return { ...result, ...readPluginSaved() };
}

export function savePlugin(name: string, change: Partial<PluginSaved>): PluginSaved {
  const before = savedPlugins()[name];
  const entry: PluginSaved = {
    on: change.on ?? before?.on ?? false,
    setup: { ...before?.setup, ...change.setup },
  };
  writePluginSaved({ ...readPluginSaved(), [name]: entry });
  return entry;
}

export function pluginValues(manifest: PluginManifest, saved: PluginSaved | undefined): Values {
  const values: Values = { ...configValues(manifest), ...saved?.setup, engine: engineFolder() };
  for (const field of manifest.setup) {
    if (field.kind === "copy")
      values[field.key] = field.value && fill(field.value, values, field.shell);
  }
  return values;
}
