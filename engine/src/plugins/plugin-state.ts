import type { Part } from "../core/doctor.ts";
import type { PluginManifest, PluginSaved } from "./plugins.ts";
import { loadPlugins } from "./plugins.ts";
import { savedPlugins } from "./plugin-values.ts";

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
  if (manifest.state === "planned") return { name: manifest.name, state: "planned" };
  if (!saved || !saved.on) {
    return { name: manifest.name, state: "off", fix: "Connect it in Settings." };
  }

  const fields = manifest.setup.filter((f) => f.kind !== "copy");
  const missing = fields.find((f) => {
    const val = saved.setup?.[f.key];
    return !val || val.trim() === "";
  });

  if (missing) {
    return { name: manifest.name, state: "not set up", fix: `Fill in ${missing.label}.` };
  }

  const urlFields = manifest.setup.filter((f) => f.key.endsWith("_url"));
  for (const f of urlFields) {
    const val = saved.setup?.[f.key];
    if (val && !val.startsWith("http://") && !val.startsWith("https://")) {
      return {
        name: manifest.name,
        state: "broken",
        fix: `${f.label} must start with http:// or https://.`,
      };
    }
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
  const status = pluginState(manifest, saved);
  return status.state === "on";
}
