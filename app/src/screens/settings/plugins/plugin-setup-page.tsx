import { useEffect } from "react";
import { backUp, go } from "@/lib/platform/router.ts";
import type { Plugin } from "@/lib/sync/plugins-api.ts";
import { pagePath, pluginPath, useShownPlugin } from "@/screens/settings/page-ids.ts";
import type { SettingsState } from "@/screens/settings/use-settings.ts";
import { PluginFrame } from "./plugin-frame.tsx";
import { canConnect, setupSteps } from "./plugin-steps.ts";
import { isSetUp, setupTitle, SetupView } from "./setup-view.tsx";
import type { PluginBox } from "./use-plugins.ts";

function SetupOrLeave({ plugin, box }: { plugin: Plugin; box: PluginBox }) {
  const hasSteps = canConnect(plugin) && setupSteps(plugin).length > 0;
  const canShow = isSetUp(plugin, box) || hasSteps;
  const page = pluginPath(plugin.name);

  useEffect(() => {
    if (!canShow) go(page, true);
  }, [canShow, page]);

  if (!canShow) return null;
  return <SetupView plugin={plugin} box={box} onDone={() => backUp(pagePath("plugins"))} />;
}

export function PluginSetupPage({ settings }: { settings: SettingsState }) {
  const { plugins } = settings;
  return (
    <PluginFrame
      settings={settings}
      parent={pluginPath(useShownPlugin())}
      titleOf={(plugin) => setupTitle(plugin, plugins)}
    >
      {(plugin) => <SetupOrLeave plugin={plugin} box={plugins} />}
    </PluginFrame>
  );
}
