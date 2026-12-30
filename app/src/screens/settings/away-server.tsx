import { ChartPieIcon, CloudSlashIcon, SparkleIcon } from "@/components/icons/phosphor/index.ts";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { CheckAgainButton } from "./check-again-button.tsx";
import styles from "./settings.module.css";
import { lastReachedText } from "./settings-text.ts";
import type { SettingsState } from "./use-settings.ts";

export function AwayServer({ settings }: { settings: SettingsState }) {
  return (
    <div className={styles.stack}>
      <List>
        <ListRow
          variant="danger"
          icon={CloudSlashIcon}
          title={copy.settings.awayTitle}
          sub={lastReachedText(settings.lastSync)}
        />
        <ListRow title={copy.settings.awaySafe} />
        <ListRow title={copy.settings.awayDo} />
      </List>
      <CheckAgainButton onCheck={settings.checkAgain} />
      <List>
        <ListRow
          icon={ChartPieIcon}
          title={copy.settings.storage}
          sub={copy.settings.needsServer}
        />
        <ListRow
          icon={SparkleIcon}
          title={copy.setup.agent.title}
          sub={copy.settings.needsServer}
        />
      </List>
    </div>
  );
}
