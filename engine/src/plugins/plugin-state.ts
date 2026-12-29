import type { Part } from "../core/doctor.ts";
import type { PluginManifest, PluginSaved, SetupField } from "./plugins.ts";
import { loadPlugins } from "./plugins.ts";
import { keySaved, lineChanged, savedPlugins } from "./plugin-values.ts";

export type PluginStateName = "on" | "off" | "not set up" | "broken" | "planned";

export interface PluginStatus {
  name: string;
  state: PluginStateName;
  fix?: string;
}

export function pluginState(
  manifest: PluginManifest,
  saved: PluginSaved | undefined,
): PluginStatus {
  const status = setupState(manifest, saved);
  if (status.state !== "on") return status;
  const old = manifest.setup.find(
    (f) => f.kind === "copy" && lineChanged(manifest.name, f.key, saved!),
  );
  if (!old) return status;
  return { name: manifest.name, state: "broken", fix: `${old.label} changed. Copy it again.` };
}

function filled(name: string, field: SetupField, saved: PluginSaved): boolean {
  if (field.kind === "secret" || field.kind === "oauth") return keySaved(name, field.key);
  return !!saved.setup?.[field.key]?.trim();
}

function badAddress(field: SetupField, saved: PluginSaved): boolean {
  const value = field.key.endsWith("_url") ? saved.setup?.[field.key] : undefined;
  return !!value && !/^https?:\/\//.test(value);
}

function setupState(manifest: PluginManifest, saved: PluginSaved | undefined): PluginStatus {
  if (manifest.state === "planned") return { name: manifest.name, state: "planned" };
  if (!saved || !saved.on) {
    return { name: manifest.name, state: "off", fix: "Connect it in Settings." };
  }

  const fields = manifest.setup.filter((f) => f.kind !== "copy");
  const missing = fields.find((f) => !filled(manifest.name, f, saved));

  if (missing) {
    const fix = missing.kind === "oauth" ? `Connect ${manifest.title} again.` : `Fill in ${missing.label}.`;
    return { name: manifest.name, state: "not set up", fix };
  }

  const url = manifest.setup.find((f) => badAddress(f, saved));
  if (url) {
    return {
      name: manifest.name,
      state: "broken",
      fix: `${url.label} must start with http:// or https://.`,
    };
  }

  return { name: manifest.name, state: "on" };
}

export function pluginParts(): Part[] {
  const manifests = loadPlugins().filter((m) => m.state !== "planned");
  const saved = savedPlugins();
  return manifests.map((manifest) => {
    const status = pluginState(manifest, saved[manifest.name]);
    switch (status.state) {
      case "on":
        return { name: `plugin ${manifest.name}`, state: "set", required: false };
      case "broken":
        return {
          name: `plugin ${manifest.name}`,
          state: "broken",
          required: false,
          fix: status.fix,
        };
      default:
        return {
          name: `plugin ${manifest.name}`,
          state: "not set",
          required: false,
          fix: status.fix,
        };
    }
  });
}

export function pluginOn(name: string): boolean {
  const manifests = loadPlugins();
  const manifest = manifests.find((m) => m.name === name);
  if (!manifest) return false;
  const saved = savedPlugins()[name];
  return setupState(manifest, saved).state === "on";
}
