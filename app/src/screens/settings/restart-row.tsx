import { ArrowsClockwiseIcon } from "@/components/icons/phosphor/index.ts";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import type { SettingsState } from "./use-settings.ts";

export function RestartRow({ restart }: Pick<SettingsState, "restart">) {
  if (restart.busy)
    return <ListRow title={copy.settings.restarting} sub={copy.settings.restartHint} busy />;
  return (
    <ListRow
      icon={ArrowsClockwiseIcon}
      title={copy.settings.restart}
      sub={copy.settings.restartWhen}
      onClick={restart.start}
    />
  );
}
