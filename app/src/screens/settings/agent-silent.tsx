import { WarningIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import type { FoundModel } from "@/lib/sync/agent-api.ts";
import styles from "./settings.module.css";

const words = copy.setup.agent;

export interface AgentSilentProps {
  model: FoundModel;
  isLinked: boolean;
  onCheck: () => void;
}

export function AgentSilent({ model, isLinked, onCheck }: AgentSilentProps) {
  const { name, from } = model;
  return (
    <div className={styles.stack} role="alert">
      <List>
        <ListRow
          variant="danger"
          icon={WarningIcon}
          title={words.stopped}
          sub={words.stoppedWhat(name, from)}
        />
        <ListRow title={isLinked ? words.safeLinked : words.safe} />
        <ListRow title={words.stoppedNext(from)} />
      </List>
      <Button variant="outlined" block onClick={onCheck}>
        {words.checkAgain}
      </Button>
    </div>
  );
}
