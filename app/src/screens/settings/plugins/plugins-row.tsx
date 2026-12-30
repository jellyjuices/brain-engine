import { PuzzlePieceIcon } from "@/components/icons/phosphor/index.ts";
import { copy } from "@/content/index.ts";
import { OpenRow } from "@/screens/settings/open-row.tsx";
import type { SettingsState } from "@/screens/settings/use-settings.ts";

function pluginsLine({ away, plugins: { loaded } }: SettingsState): string | undefined {
  if (away || loaded.kind !== "ready") return undefined;
  return copy.plugins.used(loaded.data.filter(({ state }) => state === "on").length);
}

export function PluginsRow({ settings }: { settings: SettingsState }) {
  return (
    <OpenRow
      page="plugins"
      icon={PuzzlePieceIcon}
      title={copy.plugins.title}
      sub={pluginsLine(settings)}
    />
  );
}
