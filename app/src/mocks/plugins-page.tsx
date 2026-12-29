import type { Plugin } from "@/lib/sync/plugins-api.ts";
import { ConnectButton } from "@/screens/settings/plugins/connect-button.tsx";
import { DisconnectButton } from "@/screens/settings/plugins/disconnect-button.tsx";
import { NotReady } from "@/screens/settings/plugins/not-ready.tsx";
import { PluginFacts } from "./plugins-facts.tsx";
import { PluginFix } from "./plugins-fix.tsx";
import { PluginHero } from "./plugins-hero.tsx";
import { PluginSettings } from "./plugins-settings.tsx";
import { usePageNav } from "./settings-page-nest.tsx";
import type { SamplePlugins } from "./use-plugins.ts";
import styles from "./plugins-mock.module.css";

export function PluginPage({ plugin, box }: { plugin: Plugin; box: SamplePlugins }) {
  const { open } = usePageNav();
  const shared = { plugin, box, onSetup: () => open(`plugin-${plugin.name}-setup`) };
  return (
    <div className={styles.detail}>
      <PluginHero plugin={plugin} />
      {plugin.state === "broken" && <PluginFix {...shared} />}
      {plugin.state === "planned" && <NotReady title={plugin.title} />}
      {plugin.on && <PluginSettings {...shared} />}
      <PluginFacts plugin={plugin} />
      {plugin.state === "off" && <ConnectButton {...shared} />}
      {plugin.on && <DisconnectButton {...shared} />}
    </div>
  );
}
