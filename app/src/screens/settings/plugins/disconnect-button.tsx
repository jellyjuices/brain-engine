import { Button } from "@/components/button/button.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { useGuarded } from "@/hooks/use-guarded.ts";
import type { Plugin } from "@/lib/sync/plugins-api.ts";
import type { PluginBox } from "./use-plugins.ts";

const words = copy.plugins;

export function DisconnectButton({ plugin, box }: { plugin: Plugin; box: PluginBox }) {
  const { name, title, stops = "" } = plugin;
  const { busy, run } = useGuarded();

  async function disconnect() {
    const answer = await confirmSheet(words.disconnectAsk(title), stops, [
      { id: "disconnect", label: words.disconnect(title), variant: "danger" },
      { id: "keep", label: words.keep, variant: "outlined" },
    ]);
    if (answer !== "disconnect" || !(await box.save(name, { on: false }))) return;
    box.finish(name);
    toast(words.disconnected(title));
  }

  return (
    <Button block variant="danger" disabled={busy} onClick={() => void run(disconnect)}>
      {words.disconnect(title)}
    </Button>
  );
}
