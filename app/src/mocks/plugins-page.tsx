import { Button } from "@/components/button/button.tsx";
import { Panel } from "@/components/panel/panel.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import type { MockPlugin } from "./plugins-data.ts";
import { PluginFacts } from "./plugins-facts.tsx";
import { PluginFix } from "./plugins-fix.tsx";
import { PluginHero } from "./plugins-hero.tsx";
import { PluginSettings } from "./plugins-settings.tsx";
import { pluginState, setupSteps } from "./plugins-steps.ts";
import { PLUGIN_WORDS } from "./plugins-words.ts";
import { usePageNav } from "./settings-page-nest.tsx";
import type { PluginBox } from "./use-plugins.ts";
import { useWait } from "./use-wait.ts";
import styles from "./plugins-mock.module.css";

interface PluginPageProps {
  plugin: MockPlugin;
  box: PluginBox;
}

function ConnectButton({ plugin, box }: PluginPageProps) {
  const { name, title } = plugin;
  const { open } = usePageNav();
  const { waiting, wait } = useWait();
  const begun = box.begun[name] !== undefined;

  function openSetup() {
    if (!begun) box.reach(name, 0);
    open(`plugin-${name}-setup`);
  }

  function connect() {
    const typesFirst = setupSteps(plugin)[0]?.kind === "type";
    if (begun || typesFirst) openSetup();
    else wait(openSetup);
  }

  return (
    <Button
      block
      size="lg"
      busy={waiting}
      busyLabel={PLUGIN_WORDS.connecting(title)}
      disabled={waiting}
      onClick={connect}
    >
      {begun ? PLUGIN_WORDS.finish : PLUGIN_WORDS.connect(title)}
    </Button>
  );
}

function DisconnectButton({ plugin, box }: PluginPageProps) {
  const { title, stops } = plugin;

  async function disconnect() {
    const answer = await confirmSheet(PLUGIN_WORDS.disconnectAsk(title), stops, [
      { id: "disconnect", label: PLUGIN_WORDS.disconnect(title), variant: "danger" },
      { id: "keep", label: PLUGIN_WORDS.keep, variant: "outlined" },
    ]);
    if (answer !== "disconnect") return;
    box.disconnect(plugin);
    toast(PLUGIN_WORDS.disconnected(title));
  }

  return (
    <Button block variant="danger" onClick={() => void disconnect()}>
      {PLUGIN_WORDS.disconnect(title)}
    </Button>
  );
}

function NotReady({ title }: { title: string }) {
  return (
    <Panel>
      <div className={styles.notice}>
        <p>{PLUGIN_WORDS.notReady(title)}</p>
        <p className={styles.help}>{PLUGIN_WORDS.notReadyNow(title)}</p>
      </div>
    </Panel>
  );
}

export function PluginPage({ plugin, box }: PluginPageProps) {
  const state = pluginState(plugin);
  return (
    <div className={styles.detail}>
      <PluginHero plugin={plugin} />
      {state === "broken" && <PluginFix plugin={plugin} box={box} />}
      {state === "planned" && <NotReady title={plugin.title} />}
      {plugin.on && <PluginSettings plugin={plugin} box={box} />}
      <PluginFacts plugin={plugin} />
      {state === "available" && <ConnectButton plugin={plugin} box={box} />}
      {plugin.on && <DisconnectButton plugin={plugin} box={box} />}
    </div>
  );
}
