import { NotePencilIcon } from "@/components/icons/phosphor/index.ts";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { OpenRow } from "./open-row.tsx";
import type { SettingsState } from "./use-settings.ts";
import { levelSummary } from "./write-levels.ts";

export function IntakeRow({ settings }: { settings: SettingsState }) {
  const { away, privacy } = settings;
  const { loaded } = privacy.intake;
  const row = { icon: NotePencilIcon, title: copy.privacy.intake.title };
  if (away) return <ListRow {...row} sub={copy.settings.needsServer} />;
  return (
    <OpenRow
      page="privacy/intake"
      {...row}
      sub={loaded.kind === "ready" ? levelSummary(loaded.data) : undefined}
    />
  );
}
