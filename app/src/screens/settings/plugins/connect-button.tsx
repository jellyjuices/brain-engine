import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";
import { useGuarded } from "@/hooks/use-guarded.ts";
import type { Plugin } from "@/lib/sync/plugins-api.ts";
import { signIn } from "@/lib/flows/plugins/plugins-flow.ts";
import { canConnect, setupSteps, signInField } from "./plugin-steps.ts";
import type { PluginBox } from "./use-plugins.ts";

const words = copy.plugins;

export interface ConnectButtonProps {
  plugin: Plugin;
  box: PluginBox;
  onSetup: () => void;
}

export function ConnectButton({ plugin, box, onSetup }: ConnectButtonProps) {
  const { name, title } = plugin;
  const { busy, run } = useGuarded();
  const isBegun = box.begun[name] !== undefined;

  async function connect() {
    if (signInField(plugin)) return signIn(name);
    if (setupSteps(plugin).length === 0) {
      if (await box.save(name, { on: true })) onSetup();
      return;
    }
    if (!isBegun) box.reach(name, 0);
    onSetup();
  }

  return (
    <Button
      block
      size="lg"
      busy={busy}
      busyLabel={words.connecting(title)}
      disabled={busy || !canConnect(plugin)}
      onClick={() => void run(connect)}
    >
      {isBegun ? words.finish : words.connect(title)}
    </Button>
  );
}
