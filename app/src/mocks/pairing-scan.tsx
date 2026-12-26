import { KeyboardIcon, ScanIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { copy } from "@/content/index.ts";
import { LINK_WORDS } from "./pairing-words.ts";
import styles from "./pairing-scan.module.css";

export interface PairingScanProps {
  allowed: boolean;
  onScan: () => void;
  onCode: () => void;
  onCancel: () => void;
}

export function PairingScan({ allowed, onScan, onCode, onCancel }: PairingScanProps) {
  if (!allowed)
    return (
      <EmptyState
        title={LINK_WORDS.noCamera}
        action={
          <Button icon={KeyboardIcon} onClick={onCode}>
            {LINK_WORDS.enter}
          </Button>
        }
      />
    );
  return (
    <div className={styles.scan}>
      <button type="button" className={styles.camera} onClick={onScan}>
        <ScanIcon weight="thin" aria-hidden="true" />
        {LINK_WORDS.mockScan}
      </button>
      <Button block variant="outlined" onClick={onCancel}>
        {copy.common.cancel}
      </Button>
    </div>
  );
}
