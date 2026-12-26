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
import { copyValue, savedPlugins } from "../../plugins/plugin-values.ts";
import { calendarFeed } from "../../todos/calendar.ts";

function fieldValue(
  plugin: string,
  field: PluginManifest["setup"][number],
  saved: PluginSaved | undefined,
  caller: string | undefined,
): Pick<PluginSetupView, "value" | "unavailable"> {
  if (field.kind === "secret") return {};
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

function setupValue(manifest: PluginManifest, key: string, value: unknown): string {
  const field = manifest.setup.find((f) => f.key === key);
  if (!field) throw new HttpError(400, `${manifest.name} has no setup field ${key}.`);
  if (field.kind === "secret")
    throw new HttpError(400, `${key} is a secret. Put it in the config folder, not here.`);
  if (typeof value !== "string")
    throw new HttpError(400, `Setup value for ${key} must be a string.`);
  return value;
}

export function putPlugin(c: Ctx): { plugins: PluginView[] } {
  const manifest = manifestFor(c.body.name);
  const { on, setup } = c.body;
  if (on !== undefined && typeof on !== "boolean")
    throw new HttpError(400, `"on" must be a boolean.`);
  if (on && manifest.state === "planned")
    throw new HttpError(400, `${manifest.title} is not ready yet.`);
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
