import { DeviceMobileIcon, ExportIcon, PlusSquareIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import lock from "@/screens/lock/lock.module.css";
import { PAIR_WORDS, WORKING_CODE } from "./pairing-data.ts";
import styles from "./pairing-mock.module.css";

const PICTURES = [ExportIcon, PlusSquareIcon, DeviceMobileIcon];

export function PairingGuide({ onStay }: { onStay: () => void }) {
  return (
    <div className={lock.lockPanel}>
      <div className={styles.intro}>
        <h1 className={styles.heading}>{PAIR_WORDS.guideTitle}</h1>
        <p className={styles.hint}>{PAIR_WORDS.guideHint}</p>
      </div>
      <List label={PAIR_WORDS.guideTitle}>
        {PAIR_WORDS.guide.map((title, i) => (
          <ListRow key={title} icon={PICTURES[i]} title={title} />
        ))}
      </List>
      <div className={styles.code}>
        <p className={styles.hint}>{PAIR_WORDS.yourCode}</p>
        <p className={styles.codeText}>{WORKING_CODE}</p>
      </div>
      <Button variant="outlined" block onClick={onStay}>
        {PAIR_WORDS.stayInSafari}
      </Button>
    </div>
  );
}
