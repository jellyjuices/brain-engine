import { DeviceMobileIcon, ExportIcon, PlusSquareIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { Panel } from "@/components/panel/panel.tsx";
import lock from "@/screens/lock/lock.module.css";
import { SAMPLE_CODE } from "./pair-data.ts";
import styles from "./setup-mock.module.css";

export function PairHomeScreen({ onPairHere }: { onPairHere: () => void }) {
  return (
    <div className={styles.pairScreen}>
      <div className={lock.lockPanel}>
        <p className={lock.wordmark}>brain</p>
        <h1 className={styles.heading}>Add Brain to your Home Screen</h1>
        <List label="Steps">
          <ListRow icon={ExportIcon} title="Tap Share in your browser" />
          <ListRow icon={PlusSquareIcon} title="Tap Add to Home Screen" />
          <ListRow icon={DeviceMobileIcon} title="Open Brain there and type this code" />
        </List>
        <Panel label="Code">
          <p className={styles.code}>{SAMPLE_CODE}</p>
        </Panel>
        <p className={styles.note}>The code works once and ends after 10 minutes.</p>
        <Button block variant="outlined" onClick={onPairHere}>
          Pair this browser instead
        </Button>
      </div>
    </div>
  );
}
