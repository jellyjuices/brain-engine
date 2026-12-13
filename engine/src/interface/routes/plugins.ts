import { HttpError } from "../server-auth.ts";
import type { Ctx } from "../server-context.ts";
import {
  loadPlugins,
  readPluginSaved,
  writePluginSaved,
  type PluginManifest,
  type PluginSaved,
} from "../../plugins/plugins.ts";
import { pluginState } from "../../plugins/plugin-state.ts";

interface SetupEntry {
  key: string;
  label: string;
  kind: string;
  help: string;
  value?: string;
}

interface PluginEntry {
  name: string;
  title: string;
  does: string;
  state: string;
  fix?: string;
  on: boolean;
  setup: SetupEntry[];
}

function buildEntry(
  manifest: PluginManifest,
  saved: { on: boolean; setup: Record<string, string> } | undefined,
): PluginEntry {
  const status = pluginState(manifest, saved);
  const on = saved?.on ?? false;
  const setup: SetupEntry[] = [];
  for (const field of manifest.setup) {
    const entry: SetupEntry = {
      key: field.key,
      label: field.label,
      kind: field.kind,
      help: field.help,
    };
    if (field.kind !== "secret" && field.kind !== "copy" && saved?.setup) {
      const val = saved.setup[field.key];
      if (val) {
        entry.value = val;
      }
    }
    setup.push(entry);
  }
  return {
    name: manifest.name,
    title: manifest.title,
    does: manifest.does,
    state: status.state,
    fix: status.fix,
    on,
    setup,
  };
}

export function getPlugins(_c: Ctx): { plugins: PluginEntry[] } {
  const manifests = loadPlugins();
  const saved = readPluginSaved();
  const plugins = manifests.map((m) => buildEntry(m, saved[m.name]));
  return { plugins };
}

function manifestFor(name: unknown): PluginManifest {
  if (typeof name !== "string" || !name) throw new HttpError(400, "Missing plugin name.");
  const manifest = loadPlugins().find((m) => m.name === name);
  if (!manifest) throw new HttpError(404, `No plugin named ${name}.`);
  return manifest;
}

function setupValue(manifest: PluginManifest, key: string, value: unknown): string {
  const field = manifest.setup.find((f) => f.key === key);
  if (!field) throw new HttpError(400, `${manifest.name} has no setup field ${key}.`);
  if (field.kind === "secret")
    throw new HttpError(400, `${key} is a secret. Put it in the config folder, not here.`);
  if (typeof value !== "string")
    throw new HttpError(400, `Setup value for ${key} must be a string.`);
  return value;
}

export function putPlugin(c: Ctx): { plugins: PluginEntry[] } {
  const manifest = manifestFor(c.body.name);
  const { on, setup } = c.body;
  if (on !== undefined && typeof on !== "boolean")
    throw new HttpError(400, `"on" must be a boolean.`);
  const all = readPluginSaved();
  const entry: PluginSaved = all[manifest.name] ?? { on: false, setup: {} };
  if (typeof on === "boolean") entry.on = on;
  for (const [key, value] of Object.entries((setup ?? {}) as Record<string, unknown>)) {
    entry.setup[key] = setupValue(manifest, key, value);
  }
  all[manifest.name] = entry;
  writePluginSaved(all);
  return { plugins: [buildEntry(manifest, entry)] };
}
