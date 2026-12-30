import { LinkIcon, SparkleIcon } from "@/components/icons/phosphor/index.ts";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { ONLINE_WORDS } from "./go-online-data.ts";
import { RUNNER_WORDS } from "./intake-runner-data.ts";
import styles from "./onboarding.module.css";

export type OnboardingSettingsProps =
  | { row: "agent"; value: string; onOpen: () => void }
  | { row: "devices"; value: string; onOpen?: () => void };

export function OnboardingSettings({ row, value, onOpen }: OnboardingSettingsProps) {
  const agent = row === "agent";
  return (
    <div className={styles.settings}>
      <PageHeader title={copy.settings.homeServer} />
      <List>
        <ListRow
          icon={agent ? SparkleIcon : LinkIcon}
          title={agent ? RUNNER_WORDS.title : ONLINE_WORDS.title}
          sub={value}
          chevron={!!onOpen}
          onClick={onOpen}
        />
      </List>
    </div>
  );
}
