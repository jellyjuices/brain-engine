import type { PluginState } from "@/components/plugin-card/plugin-icon.tsx";
import { copy } from "@/content/index.ts";
import type { Plugin, PluginField } from "@/lib/sync/plugins-api.ts";

export interface SetupStep {
  title: string;
  kind: "type" | "copy" | "paste";
  field: PluginField;
}

const CARD_STATES: Record<Plugin["state"], PluginState> = {
  on: "connected",
  off: "available",
  "not set up": "broken",
  broken: "broken",
  planned: "planned",
};

export function cardState({ state }: Plugin): PluginState {
  return CARD_STATES[state];
}

export function isBadAddress(key: string, value: string): boolean {
  return key.endsWith("_url") && !/^https?:\/\//.test(value);
}

export function badField({ state, setup }: Plugin): PluginField | undefined {
  if (state !== "broken") return undefined;
  return setup.find(
    ({ key, kind, value }) => kind === "text" && !!value && isBadAddress(key, value),
  );
}

export function setupSteps({ setup }: Plugin): SetupStep[] {
  return setup.flatMap((field): SetupStep[] => {
    if (field.kind === "choice" || field.kind === "oauth") return [];
    if (field.kind !== "copy") return [{ title: field.label, kind: "type", field }];
    return [
      { title: copy.plugins.copyField(field.label), kind: "copy", field },
      { title: copy.plugins.paste(field.to), kind: "paste", field },
    ];
  });
}

function needsValue({ key, kind, value = "", saved }: PluginField): boolean {
  return kind === "secret" ? !saved : !value.trim() || isBadAddress(key, value);
}

export function firstStep(plugin: Plugin): number {
  if (cardState(plugin) !== "broken") return 0;
  const steps = setupSteps(plugin);
  const toType = steps.findIndex(({ kind, field }) => kind === "type" && needsValue(field));
  const toCopy = steps.findIndex(({ kind }) => kind === "copy");
  return Math.max(toType < 0 ? toCopy : toType, 0);
}

export function signInField({ setup }: Plugin): PluginField | undefined {
  return setup.find(({ kind }) => kind === "oauth");
}

export function canConnect(plugin: Plugin): boolean {
  const [first] = setupSteps(plugin);
  const waits = first?.kind === "copy" && first.field.unavailable;
  return plugin.state !== "planned" && !waits && !signInField(plugin)?.unavailable;
}
