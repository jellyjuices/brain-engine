import { useState } from "react";
import { CheckIcon, CopyIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PAIR_WORDS } from "./pairing-data.ts";
import styles from "./pairing-mock.module.css";

export function PairingCopyRow({ title, value }: { title: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <ListRow
      title={
        <>
          {title}
          <span className={styles.value}>{value}</span>
        </>
      }
      end={
        <Button
          type="button"
          variant="outlined"
          size="sm"
          icon={copied ? CheckIcon : CopyIcon}
          aria-label={copied ? undefined : PAIR_WORDS.copyLabel(title)}
          onClick={() => setCopied(true)}
        >
          {copied ? PAIR_WORDS.copied : PAIR_WORDS.copy}
        </Button>
      }
    />
  );
}
