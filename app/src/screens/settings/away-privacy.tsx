import { CloudSlashIcon, SparkleIcon } from "@/components/icons/phosphor/index.ts";
import type { ReactNode } from "react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { lastAiChoice } from "@/lib/platform/ai-choice.ts";
import { CheckAgainButton } from "./check-again-button.tsx";
import styles from "./settings.module.css";

interface AwayPrivacyProps {
  onCheck: () => Promise<void>;
  children: ReactNode;
}

export function AwayPrivacy({ onCheck, children }: AwayPrivacyProps) {
  const ai = lastAiChoice();
  const words = copy.privacy.ai;
  return (
    <>
      <div className={styles.stack}>
        <List>
          <ListRow
            variant="danger"
            icon={CloudSlashIcon}
            title={copy.settings.awayTitle}
            sub={copy.privacy.awaySafe}
          />
        </List>
        <CheckAgainButton onCheck={onCheck} />
      </div>
      <List>
        <ListRow
          icon={SparkleIcon}
          title={words.title}
          sub={ai === false ? words.readsNone : copy.settings.needsServer}
          end={ai === undefined ? undefined : ai ? words.on : words.off}
        />
      </List>
      {children}
    </>
  );
}
