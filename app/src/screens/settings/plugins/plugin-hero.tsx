import { PluginIcon } from "@/components/plugin-card/plugin-icon.tsx";
import { PluginStatus } from "@/components/plugin-card/plugin-status.tsx";
import type { Plugin } from "@/lib/sync/plugins-api.ts";
import { cardState } from "./plugin-steps.ts";
import styles from "./plugins.module.css";

export function PluginHero({ plugin }: { plugin: Plugin }) {
  const state = cardState(plugin);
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
