import type { PluginState } from "@/components/plugin-card/plugin-icon.tsx";
import type { MockPlugin, PluginField } from "./plugins-data.ts";
import { PLUGIN_WORDS } from "./plugins-words.ts";

export interface SetupStep {
  title: string;
  kind: "type" | "copy" | "paste";
  field: PluginField;
}

export function isBadAddress(key: string, value: string): boolean {
  return key.endsWith("_url") && !/^https?:\/\//.test(value);
}

export function badField({ on, setup }: MockPlugin): PluginField | undefined {
  if (!on) return undefined;
  return setup.find(({ key, value = "" }) => isBadAddress(key, value));
}

export function pluginState(plugin: MockPlugin): PluginState {
  if (plugin.signIn) return "planned";
  if (!plugin.on) return "available";
  return plugin.staleCopy || badField(plugin) ? "broken" : "connected";
}

export function isCopied({ setup }: MockPlugin, key: string): boolean {
  return setup.some(({ kind, value }) => kind === "copy" && !!value?.includes(`{${key}}`));
}

export function setupSteps({ setup }: MockPlugin): SetupStep[] {
  return setup.flatMap((field): SetupStep[] => {
    if (field.kind !== "copy") return [{ title: field.label, kind: "type", field }];
    return [
      { title: PLUGIN_WORDS.copyField(field.label), kind: "copy", field },
      { title: PLUGIN_WORDS.paste(field.to ?? ""), kind: "paste", field },
    ];
  });
}

export function copyText({ setup }: MockPlugin, { value = "" }: PluginField): string {
  return setup.reduce((text, field) => text.replace(`{${field.key}}`, field.value ?? ""), value);
}
