import { PluginGallery } from "./plugins-gallery.tsx";
import { PluginPage } from "./plugins-page.tsx";
import { PluginSetup } from "./plugins-setup.tsx";
import { pluginState } from "./plugins-steps.ts";
import { PLUGIN_WORDS } from "./plugins-words.ts";
import { PLUGIN_ROOT } from "./settings-page-data.ts";
import type { PageTree } from "./settings-page-nest.tsx";
import { usePlugins } from "./use-plugins.ts";

export function usePluginPages(view: string): PageTree {
  const box = usePlugins(view);
  const connectedCount = box.plugins.filter((plugin) => pluginState(plugin) === "connected").length;
  const pages: PageTree = {
    plugins: {
      title: PLUGIN_ROOT.title,
      sub: PLUGIN_ROOT.hint,
      summary: box.plugins.length > 0 ? PLUGIN_ROOT.used(connectedCount) : undefined,
      fault: box.plugins.find((plugin) => pluginState(plugin) === "broken")?.title,
      body: <PluginGallery view={view} plugins={box.plugins} />,
    },
  };
  for (const plugin of box.plugins) {
    const { name, title } = plugin;
    const connected = pluginState(plugin) === "connected";
    pages[`plugin-${name}`] = {
      parent: "plugins",
      title,
      body: <PluginPage plugin={plugin} box={box} />,
    };
    pages[`plugin-${name}-setup`] = {
      parent: `plugin-${name}`,
      title: connected ? PLUGIN_WORDS.nowConnected(title) : PLUGIN_WORDS.connect(title),
      body: <PluginSetup plugin={plugin} box={box} />,
    };
  }
  return pages;
}
