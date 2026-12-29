import { copy } from "@/content/index.ts";
import type { Plugin } from "@/lib/sync/plugins-api.ts";
import { PluginHero } from "./plugin-hero.tsx";
import { SetupDone } from "./setup-done.tsx";
import { SetupSteps } from "./setup-steps.tsx";
import type { PluginBox } from "./use-plugins.ts";
import styles from "./plugins.module.css";

export interface SetupViewProps {
  plugin: Plugin;
  box: PluginBox;
  onDone: () => void;
}

export function isSetUp({ name, state }: Plugin, { begun }: Pick<PluginBox, "begun">): boolean {
  return state === "on" && begun[name] === undefined;
}

export function setupTitle(plugin: Plugin, box: Pick<PluginBox, "begun">): string {
  const { nowConnected, connect } = copy.plugins;
  return isSetUp(plugin, box) ? nowConnected(plugin.title) : connect(plugin.title);
}

export function SetupView({ plugin, box, onDone }: SetupViewProps) {
  return (
    <div className={styles.detail}>
      <PluginHero plugin={plugin} />
      {isSetUp(plugin, box) ? (
        <SetupDone now={plugin.now} onDone={onDone} />
      ) : (
        <SetupSteps plugin={plugin} box={box} />
      )}
    </div>
  );
}
