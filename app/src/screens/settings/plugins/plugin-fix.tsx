import { ShieldCheckIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { Panel } from "@/components/panel/panel.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { useGuarded } from "@/hooks/use-guarded.ts";
import type { Plugin, PluginField } from "@/lib/sync/plugins-api.ts";
import { signIn } from "@/lib/flows/plugins/plugins-flow.ts";
import { badField, signInField } from "./plugin-steps.ts";
import type { PluginBox } from "./use-plugins.ts";
import styles from "./plugins.module.css";

const words = copy.plugins;

export interface PluginFixProps {
  plugin: Plugin;
  box: PluginBox;
  onSetup: () => void;
}

function withHttp({ value = "" }: PluginField): string {
  return `http://${value.trim().replace(/^\w*:?\/\//, "")}`;
}

function reason({ title, state, fix }: Plugin, bad?: PluginField): string {
  if (bad) return words.broken(title, bad.label);
  return state === "not set up" && fix ? fix : words.stale(title);
}

export function PluginFix({ plugin, box, onSetup }: PluginFixProps) {
  const { name, title, safe } = plugin;
  const { busy, run } = useGuarded();
  const bad = badField(plugin);

  async function saveAddress({ key }: PluginField, address: string) {
    const next = await box.save(name, { setup: { [key]: address } });
    if (next?.state === "on") toast(words.fixed(title));
    else if (next) onSetup();
  }

  return (
    <Panel label={words.states.broken}>
      <p>{reason(plugin, bad)}</p>
      {safe && (
        <p className={styles.safe}>
          <Icon icon={ShieldCheckIcon} weight="fill" />
          {safe}
        </p>
      )}
      {bad ? (
        <Button
          block
          busy={busy}
          busyLabel={words.fixing}
          disabled={busy}
          onClick={() => void run(() => saveAddress(bad, withHttp(bad)))}
        >
          {words.fixAddress(withHttp(bad))}
        </Button>
      ) : signInField(plugin) ? (
        <Button block busy={busy} disabled={busy} onClick={() => void run(() => signIn(name))}>
          {words.connect(title)}
        </Button>
      ) : (
        <Button block onClick={onSetup}>
          {words.finish}
        </Button>
      )}
    </Panel>
  );
}
