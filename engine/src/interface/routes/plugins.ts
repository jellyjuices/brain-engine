import { HttpError } from "../server-auth.ts";
import type { Ctx } from "../server-context.ts";
import { TextBody } from "../server-send.ts";
import {
  loadPlugins,
  readPluginSaved,
  writePluginSaved,
  type PluginManifest,
  type PluginSaved,
} from "../../plugins/plugins.ts";
import { pluginOn, pluginState } from "../../plugins/plugin-state.ts";
import { copyValue, savedPlugins } from "../../plugins/plugin-values.ts";
import { calendarFeed } from "../../todos/calendar.ts";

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

function fieldValue(
  plugin: string,
  field: PluginManifest["setup"][number],
  saved: PluginSaved | undefined,
  caller: string | undefined,
) {
  if (field.kind === "secret") return undefined;
  if (field.kind !== "copy") return saved?.setup?.[field.key];
  return caller === "agent" ? undefined : copyValue(plugin, field.key, saved);
}

function buildEntry(
  manifest: PluginManifest,
  saved: PluginSaved | undefined,
  caller: string | undefined,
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
    const value = fieldValue(manifest.name, field, saved, caller);
    if (value) entry.value = value;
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

export function getPlugins(c: Ctx): { plugins: PluginEntry[] } {
  const manifests = loadPlugins();
  const saved = savedPlugins();
  const plugins = manifests.map((m) => buildEntry(m, saved[m.name], c.caller));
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
  const saved = savedPlugins();
  const entry: PluginSaved = saved[manifest.name] ?? { on: false, setup: {} };
  if (typeof on === "boolean") entry.on = on;
  for (const [key, value] of Object.entries((setup ?? {}) as Record<string, unknown>)) {
    entry.setup[key] = setupValue(manifest, key, value);
  }
  const all = { ...readPluginSaved(), [manifest.name]: entry };
  writePluginSaved(all);
  return { plugins: [buildEntry(manifest, entry, c.caller)] };
}

export function calendarRoute(c: Ctx): TextBody {
  if (!pluginOn("calendar")) throw new HttpError(404, "The calendar feed is off.");
  return new TextBody(calendarFeed(c.root), "text/calendar; charset=utf-8");
}
