import { go } from "@/lib/platform/router.ts";
import { pluginPath } from "@/screens/settings/page-ids.ts";
import type { SettingsState } from "@/screens/settings/use-settings.ts";
import { PluginCards } from "./plugin-cards.tsx";
import { PluginsNotLoaded } from "./plugins-not-loaded.tsx";
import { usePluginPages } from "./use-plugin-pages.ts";

export function PluginsPage({ settings }: { settings: SettingsState }) {
  const { kind, list, retry } = usePluginPages(settings);
  if (kind !== "ready") return <PluginsNotLoaded kind={kind} onRetry={retry} />;
  return <PluginCards plugins={list} onOpen={(name) => go(pluginPath(name))} />;
}
