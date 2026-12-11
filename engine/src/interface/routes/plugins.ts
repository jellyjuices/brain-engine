import { HttpError } from "../server-auth.ts";
import type { Ctx } from "../server-context.ts";
import { loadPlugins, readPluginSaved, writePluginSaved, type PluginManifest } from "../../plugins/plugins.ts";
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

function buildEntry(manifest: PluginManifest, saved: { on: boolean; setup: Record<string, string> } | undefined): PluginEntry {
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

export function putPlugin(c: Ctx): { plugins: PluginEntry[] } {
  const body = c.body;
  const name = body.name;
  if (typeof name !== "string" || !name) {
    throw new HttpError(400, "Missing plugin name.");
  }
  const manifests = loadPlugins();
  const manifest = manifests.find((m) => m.name === name);
  if (!manifest) {
    throw new HttpError(404, `No plugin named ${name}.`);
  }
  const saved = readPluginSaved();
  const entry = saved[name] ?? { on: false, setup: {} };
  if (body.on !== undefined && typeof body.on !== "boolean") {
    throw new HttpError(400, `"on" must be a boolean.`);
  }
  if (body.on !== undefined) {
    entry.on = body.on;
  }
  if (body.setup !== undefined) {
    const setup = body.setup as Record<string, unknown>;
    for (const key of Object.keys(setup)) {
      const field = manifest.setup.find((f) => f.key === key);
      if (!field) {
        throw new HttpError(400, `${name} has no setup field ${key}.`);
      }
      if (typeof setup[key] !== "string") {
        throw new HttpError(400, `Setup value for ${key} must be a string.`);
      }
      entry.setup[key] = setup[key];
    }
  }
  const all = readPluginSaved();
  all[name] = entry;
  writePluginSaved(all);
  return { plugins: [buildEntry(manifest, entry)] };
}
