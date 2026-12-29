import type { ReactNode } from "react";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { backUp } from "@/lib/platform/router.ts";
import type { Plugin } from "@/lib/sync/plugins-api.ts";
import settingsStyles from "@/screens/settings/settings.module.css";
import type { SettingsState } from "@/screens/settings/use-settings.ts";
import { useShellLayout } from "@/shell/use-shell-layout.ts";
import { PluginsNotLoaded } from "./plugins-not-loaded.tsx";
import { useOpenPlugin } from "./use-plugin-pages.ts";

export interface PluginFrameProps {
  settings: SettingsState;
  parent: string;
  titleOf: (plugin: Plugin) => string;
  children: (plugin: Plugin) => ReactNode;
}

export function PluginFrame({ settings, parent, titleOf, children }: PluginFrameProps) {
  const { kind, plugin, retry } = useOpenPlugin(settings);
  const wide = useShellLayout() === "wide";
  return (
    <>
      <PageHeader
        title={plugin ? titleOf(plugin) : copy.plugins.title}
        glow={!wide}
        onBack={() => backUp(parent)}
      />
      <div className={settingsStyles.body}>
        {plugin ? children(plugin) : <PluginsNotLoaded kind={kind} cards={1} onRetry={retry} />}
      </div>
    </>
  );
}
