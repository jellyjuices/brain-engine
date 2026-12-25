import { ShieldCheckIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { Panel } from "@/components/panel/panel.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import type { MockPlugin } from "./plugins-data.ts";
import { badField } from "./plugins-steps.ts";
import { PLUGIN_WORDS } from "./plugins-words.ts";
import { usePageNav } from "./settings-page-nest.tsx";
import type { PluginBox } from "./use-plugins.ts";
import { useWait } from "./use-wait.ts";
import styles from "./plugins-mock.module.css";

export function PluginFix({ plugin, box }: { plugin: MockPlugin; box: PluginBox }) {
  const { name, title, safe } = plugin;
  const { open } = usePageNav();
  const { waiting, wait } = useWait();
  const bad = badField(plugin);
  const address = `http://${bad?.value}`;

  function openSetup() {
    open(`plugin-${name}-setup`);
  }

  function fix() {
    if (!bad) return openSetup();
    wait(() => {
      const next = box.saveValue(plugin, bad.key, address);
      if (next.staleCopy) openSetup();
      else toast(PLUGIN_WORDS.fixed(title));
    });
  }

  return (
    <Panel label={copy.plugins.states.broken}>
      <p>{bad ? PLUGIN_WORDS.broken(title, bad.label) : PLUGIN_WORDS.stale(title)}</p>
      {safe && (
        <p className={styles.safe}>
          <Icon icon={ShieldCheckIcon} weight="fill" />
          {safe}
        </p>
      )}
      <Button block busy={waiting} busyLabel={PLUGIN_WORDS.fixing} disabled={waiting} onClick={fix}>
        {bad ? PLUGIN_WORDS.fixAddress(address) : PLUGIN_WORDS.finish}
      </Button>
    </Panel>
  );
}
