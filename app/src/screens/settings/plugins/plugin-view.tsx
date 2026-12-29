import type { Plugin } from "@/lib/sync/plugins-api.ts";
import { ConnectButton } from "./connect-button.tsx";
import { DisconnectButton } from "./disconnect-button.tsx";
import { NotReady } from "./not-ready.tsx";
import { PluginFacts } from "./plugin-facts.tsx";
import { PluginFix } from "./plugin-fix.tsx";
import { PluginHero } from "./plugin-hero.tsx";
import { PluginSettings } from "./plugin-settings.tsx";
import { cardState } from "./plugin-steps.ts";
import type { PluginBox } from "./use-plugins.ts";
import styles from "./plugins.module.css";

export interface PluginViewProps {
  plugin: Plugin;
  box: PluginBox;
  onSetup: () => void;
}

export function PluginView({ plugin, box, onSetup }: PluginViewProps) {
  const state = cardState(plugin);
  return (
    <div className={styles.detail}>
      <PluginHero plugin={plugin} />
      {state === "broken" && <PluginFix plugin={plugin} box={box} onSetup={onSetup} />}
      {state === "planned" && <NotReady title={plugin.title} />}
      {plugin.on && <PluginSettings plugin={plugin} box={box} />}
      <PluginFacts plugin={plugin} />
      {state === "available" && <ConnectButton plugin={plugin} box={box} onSetup={onSetup} />}
      {plugin.on && <DisconnectButton plugin={plugin} box={box} />}
    </div>
  );
}
