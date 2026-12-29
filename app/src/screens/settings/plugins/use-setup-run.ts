import { useGuarded } from "@/hooks/use-guarded.ts";
import { copyLine } from "@/lib/flows/plugins/plugins-flow.ts";
import type { Plugin, PluginField } from "@/lib/sync/plugins-api.ts";
import { firstStep, setupSteps } from "./plugin-steps.ts";
import type { PluginBox } from "./use-plugins.ts";

export function useSetupRun(plugin: Plugin, box: PluginBox) {
  const { name } = plugin;
  const { busy, doing, run } = useGuarded<"next" | "copy">();
  const steps = setupSteps(plugin);
  const last = steps.length - 1;
  const current = Math.min(box.begun[name] ?? firstStep(plugin), last);
  const isLast = current === last;

  async function goOn({ key }: PluginField, typed?: string) {
    const setup = typed === undefined ? undefined : { [key]: typed };
    box.reach(name, current);
    if ((setup || isLast) && !(await box.save(name, { setup, on: isLast || undefined }))) return;
    if (isLast) box.finish(name);
    else box.reach(name, current + 1);
  }

  async function copyField(field: PluginField) {
    box.reach(name, current);
    const isCopied = await copyLine(name, field, box.save);
    if (isCopied && steps[current]?.kind === "copy") box.reach(name, current + 1);
  }

  return {
    steps,
    current,
    isLast,
    busy,
    isSending: doing === "next",
    next: (field: PluginField, typed?: string) =>
      void run(() => goOn(field, typed), { key: "next" }),
    copyField: (field: PluginField) => void run(() => copyField(field), { key: "copy" }),
  };
}
