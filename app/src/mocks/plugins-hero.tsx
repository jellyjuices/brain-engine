import { PluginIcon } from "@/components/plugin-card/plugin-icon.tsx";
import { PluginStatus } from "@/components/plugin-card/plugin-status.tsx";
import type { MockPlugin } from "./plugins-data.ts";
import { pluginState } from "./plugins-steps.ts";
import styles from "./plugins-mock.module.css";

export function PluginHero({ plugin }: { plugin: MockPlugin }) {
  const state = pluginState(plugin);
  return (
    <div className={styles.hero}>
      <PluginIcon icon={plugin.icon} state={state} size="lg" />
      <div className={styles.heroWords}>
        <p>{plugin.does}</p>
        <PluginStatus state={state} />
      </div>
    </div>
  );
}
