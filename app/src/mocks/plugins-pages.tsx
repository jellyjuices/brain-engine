import { copy } from "@/content/index.ts";
import { faultsOf } from "@/lib/sync/plugins-api.ts";
import { setupTitle } from "@/screens/settings/plugins/setup-view.tsx";
import { PluginGallery } from "./plugins-gallery.tsx";
import { PluginPage } from "./plugins-page.tsx";
import { PluginSetup } from "./plugins-setup.tsx";
import type { PageTree } from "./settings-page-nest.tsx";
import { usePlugins } from "./use-plugins.ts";

export function usePluginPages(view: string): PageTree {
  const box = usePlugins(view);
  const connectedCount = box.plugins.filter(({ state }) => state === "on").length;
  const pages: PageTree = {
    plugins: {
      title: copy.plugins.title,
      sub: copy.plugins.hint,
      summary: box.plugins.length > 0 ? copy.plugins.used(connectedCount) : undefined,
      fault: faultsOf(box.plugins)[0]?.title,
      body: <PluginGallery view={view} plugins={box.plugins} />,
    },
  };
  for (const plugin of box.plugins) {
    const { name, title } = plugin;
    pages[`plugin-${name}`] = {
      parent: "plugins",
      title,
      body: <PluginPage plugin={plugin} box={box} />,
    };
    pages[`plugin-${name}-setup`] = {
      parent: `plugin-${name}`,
      title: setupTitle(plugin, box),
      body: <PluginSetup plugin={plugin} box={box} />,
    };
  }
  return pages;
}
