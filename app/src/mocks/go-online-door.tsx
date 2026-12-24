import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { ONLINE_WORDS } from "./go-online-data.ts";
import { PairingCopyRow } from "./pairing-copy-row.tsx";
import { BRAIN } from "./pairing-data.ts";
import styles from "./pairing-mock.module.css";

export interface GoOnlineDoorProps {
  freeHost: string;
  ownDomain: boolean;
  claudeHasToken: boolean;
}

export function GoOnlineDoor({ freeHost, ownDomain, claudeHasToken }: GoOnlineDoorProps) {
  const address = ownDomain ? BRAIN.doorAtDomain : `https://${freeHost}/mcp`;
  const [madeNew, setMadeNew] = useState(false);
  const words = ONLINE_WORDS.door;
  const kept = claudeHasToken && !madeNew;
  return (
    <>
      <List label={words.question(BRAIN.name)}>
        <PairingCopyRow title={words.address} value={address} />
        {kept ? (
          <ListRow
            title={words.kept}
            sub={words.keptHint}
            end={
              <Button type="button" variant="outlined" size="sm" onClick={() => setMadeNew(true)}>
                {words.newToken}
              </Button>
            }
          />
        ) : (
          <PairingCopyRow title={words.token} value={BRAIN.token} />
        )}
      </List>
      {!kept && <p className={styles.hint}>{words.tokenHint}</p>}
      {madeNew && <p className={styles.hint}>{words.replaced}</p>}
      {ownDomain && <p className={styles.hint}>{words.domainHint}</p>}
    </>
  );
}
