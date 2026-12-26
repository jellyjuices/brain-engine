import { CheckIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { PairingTitle } from "./pairing-title.tsx";
import { LINK_WORDS } from "./pairing-words.ts";
import page from "./pairing-page.module.css";
import styles from "./pairing-code-step.module.css";

export interface PairingWelcomeProps {
  scanned?: string;
  checking: boolean;
  onLink: () => void;
}

export function PairingWelcome({ scanned, checking, onLink }: PairingWelcomeProps) {
  return (
    <div className={page.step}>
      <PairingTitle brand>{LINK_WORDS.brain}</PairingTitle>
      <p className={page.text}>{LINK_WORDS.welcome}</p>
      <div className={page.foot}>
        {scanned && (
          <p className={styles.scanned}>
            <Icon icon={CheckIcon} />
            {LINK_WORDS.fromQr}
            <span className={styles.scannedCode}>{scanned}</span>
          </p>
        )}
        <Button size="lg" block disabled={checking} onClick={onLink}>
          {checking ? LINK_WORDS.checking : LINK_WORDS.link}
        </Button>
      </div>
    </div>
  );
}
