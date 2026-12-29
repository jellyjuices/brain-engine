import { go } from "@/lib/platform/router.ts";
import { pagePath, pluginSetupPath } from "@/screens/settings/page-ids.ts";
import type { SettingsState } from "@/screens/settings/use-settings.ts";
import { PluginFrame } from "./plugin-frame.tsx";
import { PluginView } from "./plugin-view.tsx";

export function PluginPage({ settings }: { settings: SettingsState }) {
  return (
    <PluginFrame settings={settings} parent={pagePath("plugins")} titleOf={({ title }) => title}>
      {(plugin) => (
        <PluginView
          plugin={plugin}
          box={settings.plugins}
          onSetup={() => go(pluginSetupPath(plugin.name))}
        />
      )}
    </PluginFrame>
  );
}
