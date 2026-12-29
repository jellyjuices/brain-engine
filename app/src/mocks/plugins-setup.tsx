import type { Plugin } from "@/lib/sync/plugins-api.ts";
import { SetupDone } from "@/screens/settings/plugins/setup-done.tsx";
import { isSetUp } from "@/screens/settings/plugins/setup-view.tsx";
import { PluginHero } from "./plugins-hero.tsx";
import { SetupSteps } from "./plugins-step.tsx";
import { usePageNav } from "./settings-page-nest.tsx";
import type { SamplePlugins } from "./use-plugins.ts";
import styles from "./plugins-mock.module.css";

export function PluginSetup({ plugin, box }: { plugin: Plugin; box: SamplePlugins }) {
  const { open } = usePageNav();
  const done = isSetUp(plugin, box);
  return (
    <div className={styles.detail}>
      <PluginHero plugin={plugin} />
      {done && <SetupDone now={plugin.now} onDone={() => open("plugins")} />}
      {!done && <SetupSteps plugin={plugin} box={box} />}
    </div>
  );
}
