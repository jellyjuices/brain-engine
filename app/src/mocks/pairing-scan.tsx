import { useEffect, useRef } from "react";
import { KeyboardIcon, ScanIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { PairQr } from "@/components/pair-code/pair-qr.tsx";
import { copy } from "@/content/index.ts";
import { BRAIN, workersHost } from "./pairing-data.ts";
import { LINK_WORDS } from "./pairing-words.ts";
import styles from "./pairing-scan.module.css";

const SEEN_MS = 2000;

export interface PairingScanProps {
  allowed: boolean;
  code: string;
  onScan: () => void;
  onCode: () => void;
  onCancel: () => void;
}

function CameraView({ code, onScan }: Pick<PairingScanProps, "code" | "onScan">) {
  const seen = useRef(onScan);
  useEffect(() => {
    seen.current = onScan;
  });

  useEffect(() => {
    const timer = setTimeout(() => seen.current(), SEEN_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className={styles.camera} aria-hidden="true">
      <div className={styles.seen}>
        <PairQr app={`https://${workersHost(BRAIN.account)}`} code={code.replace(" ", "")} />
      </div>
      <ScanIcon weight="thin" className={styles.frame} />
    </div>
  );
}

export function PairingScan({ allowed, code, onScan, onCode, onCancel }: PairingScanProps) {
  if (!allowed)
    return (
      <EmptyState
        title={LINK_WORDS.noCamera}
        action={
          <Button icon={KeyboardIcon} onClick={onCode}>
            {LINK_WORDS.type}
          </Button>
        }
      />
    );
  return (
    <div className={styles.scan}>
      <CameraView code={code} onScan={onScan} />
      <p className={styles.hint}>{LINK_WORDS.scanHint}</p>
      <Button block variant="outlined" onClick={onCancel}>
        {copy.common.cancel}
      </Button>
    </div>
  );
}
