import type { PluginSetupView, PluginView } from "../api-types.ts";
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
import {
  copyHash,
  copyValue,
  keyFile,
  keySaved,
  saveKey,
  savedPlugins,
} from "../../plugins/plugin-values.ts";
import { calendarFeed } from "../../todos/calendar.ts";

const secretValue = (plugin: string, key: string): Pick<PluginSetupView, "saved"> =>
  keySaved(plugin, key) ? { saved: true } : {};

function fieldValue(
  plugin: string,
  field: PluginManifest["setup"][number],
  saved: PluginSaved | undefined,
  caller: string | undefined,
): Pick<PluginSetupView, "value" | "unavailable" | "saved"> {
  if (field.kind === "secret") return secretValue(plugin, field.key);
  const isCopy = field.kind === "copy";
  const value = isCopy ? copyValue(plugin, field.key, saved) : saved?.setup?.[field.key];
  if (isCopy && !value) return { unavailable: true };
  if (!value || (isCopy && caller === "agent")) return {};
  return { value };
}

function buildEntry(
  manifest: PluginManifest,
  saved: PluginSaved | undefined,
  caller: string | undefined,
): PluginView {
  const status = pluginState(manifest, saved);
  const setup = manifest.setup.map((field) => ({
    key: field.key,
    label: field.label,
    kind: field.kind,
    help: field.help,
    to: field.to,
    caution: field.caution,
    ...fieldValue(manifest.name, field, saved, caller),
  }));
  return {
    name: manifest.name,
    title: manifest.title,
    does: manifest.does,
    icon: manifest.svg,
    reads: manifest.reads,
    changes: manifest.changes,
    needs: manifest.needs,
    now: manifest.now,
    stops: manifest.stops,
    safe: manifest.safe,
    state: status.state,
    fix: status.fix,
    on: status.state !== "planned" && (saved?.on ?? false),
    setup,
  };
}

export function getPlugins(c: Ctx): { plugins: PluginView[] } {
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

function setupChange(manifest: PluginManifest, key: string, value: unknown) {
  const field = manifest.setup.find((f) => f.key === key);
  if (!field) throw new HttpError(400, `${manifest.name} has no setup field ${key}.`);
  if (typeof value !== "string")
    throw new HttpError(400, `Setup value for ${key} must be a string.`);
  if (field.kind !== "secret") return { key, value };
  const file = keyFile(manifest.name, key);
  if (!file) throw new HttpError(400, `${key} is not a name that can hold a key.`);
  return { key, value: value.trim(), file };
}

function copiedHash(manifest: PluginManifest, key: unknown, saved: PluginSaved) {
  const field = manifest.setup.find((f) => f.key === key && f.kind === "copy");
  if (!field) throw new HttpError(400, `${manifest.name} has no line to copy by that name.`);
  const value = copyValue(manifest.name, field.key, saved);
  if (!value) throw new HttpError(400, `${field.label} is not ready yet.`);
  return { [field.key]: copyHash(value) };
}

export function putPlugin(c: Ctx): { plugins: PluginView[] } {
  const manifest = manifestFor(c.body.name);
  const { on, setup, copied } = c.body;
  if (on !== undefined && typeof on !== "boolean")
    throw new HttpError(400, `"on" must be a boolean.`);
  if (on && manifest.state === "planned")
    throw new HttpError(400, `${manifest.title} is not ready yet.`);
  const saved = savedPlugins();
  const entry: PluginSaved = saved[manifest.name] ?? { on: false, setup: {} };
  if (typeof on === "boolean") entry.on = on;
  const changes = Object.entries((setup ?? {}) as Record<string, unknown>).map(([key, value]) =>
    setupChange(manifest, key, value),
  );
  for (const { key, value, file } of changes) if (!file) entry.setup[key] = value;
  if (copied !== undefined)
    entry.copied = { ...entry.copied, ...copiedHash(manifest, copied, entry) };
  for (const { value, file } of changes) if (file) saveKey(file, value);
  const all = { ...readPluginSaved(), [manifest.name]: entry };
  writePluginSaved(all);
  return { plugins: [buildEntry(manifest, entry, c.caller)] };
}

export function calendarRoute(c: Ctx): TextBody {
  if (!pluginOn("calendar")) throw new HttpError(404, "The calendar feed is off.");
  return new TextBody(calendarFeed(c.root), "text/calendar; charset=utf-8");
}
