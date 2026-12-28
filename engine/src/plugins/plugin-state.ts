import type { Part } from "../core/doctor.ts";
import type { PluginManifest, PluginSaved, SetupField } from "./plugins.ts";
import { loadPlugins } from "./plugins.ts";
import { pluginValues, savedPlugins } from "./plugin-values.ts";

export type PluginStateName = "on" | "off" | "not set up" | "broken";

export interface PluginStatus {
  name: string;
  state: PluginStateName;
  fix?: string;
}

export function pluginState(
  manifest: PluginManifest,
  saved: PluginSaved | undefined,
): PluginStatus {
  if (!saved || !saved.on) {
    return { name: manifest.name, state: "off", fix: "Turn it on in Settings." };
  }

  const values = pluginValues(manifest, saved);
  const isMissing = (f: SetupField) => !values[f.key]?.trim();
  const missing = manifest.setup.find((f) => f.kind !== "copy" && isMissing(f));

  if (missing) {
    return { name: manifest.name, state: "not set up", fix: `Fill in ${missing.label}.` };
  }

  const badUrl = manifest.setup.find(
    (f) => f.key.endsWith("_url") && !isMissing(f) && !/^https?:\/\//.test(values[f.key]!),
  );
  if (badUrl) {
    return {
      name: manifest.name,
      state: "broken",
      fix: `${badUrl.label} must start with http:// or https://.`,
    };
  }

  const notReady = manifest.setup.find((f) => f.kind === "copy" && f.value && isMissing(f));
  if (notReady) {
    return {
      name: manifest.name,
      state: "not set up",
      fix: `${notReady.label} is not ready yet. Run ops/setup.sh in the brain engine.`,
    };
  }

  return { name: manifest.name, state: "on" };
}

export function pluginParts(): Part[] {
  const manifests = loadPlugins();
  const saved = savedPlugins();
  return manifests.map((manifest) => {
    const status = pluginState(manifest, saved[manifest.name]);
    switch (status.state) {
      case "on":
        return { name: `plugin ${manifest.name}`, state: "set", required: false };
      case "off":
      case "not set up":
        return {
          name: `plugin ${manifest.name}`,
          state: "not set",
          required: false,
          fix: status.fix,
        };
      case "broken":
        return {
          name: `plugin ${manifest.name}`,
          state: "broken",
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
