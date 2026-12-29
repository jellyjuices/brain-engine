import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { PluginCards } from "@/screens/settings/plugins/plugin-cards.tsx";
import { PluginsNotLoaded } from "@/screens/settings/plugins/plugins-not-loaded.tsx";
import { usePageNav } from "./settings-page-nest.tsx";
import { waited, type SamplePlugins } from "./use-plugins.ts";

async function check() {
  await waited();
  toast(copy.plugins.stillOffline, { tone: "error" });
}

export function PluginGallery({ view, plugins }: Pick<SamplePlugins, "view" | "plugins">) {
  const { open } = usePageNav();
  if (view === "loading" || view === "offline")
    return <PluginsNotLoaded kind={view} onRetry={check} />;
  return <PluginCards plugins={plugins} onOpen={(name) => open(`plugin-${name}`)} />;
}
