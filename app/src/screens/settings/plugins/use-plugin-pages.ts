import { useEffect } from "react";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { go } from "@/lib/platform/router.ts";
import { syncNow } from "@/lib/sync/sync.ts";
import { pagePath, useShownPlugin } from "@/screens/settings/page-ids.ts";
import type { SettingsState } from "@/screens/settings/use-settings.ts";

export function usePluginPages({ away, update, plugins }: SettingsState) {
  const { loaded, load } = plugins;
  const kind = away ? "offline" : loaded.kind;

  async function retry() {
    const [, answer] = await Promise.all([update.ask(), load()]);
    if (answer.kind === "offline") toast(copy.plugins.stillOffline, { tone: "error" });
    else void syncNow();
  }

  return { kind, list: loaded.kind === "ready" ? loaded.data : [], retry };
}

export function useOpenPlugin(settings: SettingsState) {
  const { kind, list, retry } = usePluginPages(settings);
  const name = useShownPlugin();
  const plugin = list.find((one) => one.name === name);
  const isUnknown = kind === "ready" && !plugin;

  useEffect(() => {
    if (isUnknown) go(pagePath("plugins"), true);
  }, [isUnknown]);

  if (kind === "ready" && plugin) return { kind, plugin, retry };
  return { kind: isUnknown ? "loading" : kind, plugin: undefined, retry } as const;
}
