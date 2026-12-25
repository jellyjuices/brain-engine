import { CheckIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { WORKING_CODE } from "./pairing-data.ts";
import { PairingTitle } from "./pairing-title.tsx";
import { LINK_WORDS } from "./pairing-words.ts";
import page from "./pairing-page.module.css";
import styles from "./pairing-code-step.module.css";

export interface PairingWelcomeProps {
  fromQr: boolean;
  checking: boolean;
  onLink: () => void;
}

export function PairingWelcome({ fromQr, checking, onLink }: PairingWelcomeProps) {
  return (
    <div className={page.step}>
      <PairingTitle brand>{LINK_WORDS.brain}</PairingTitle>
      <p className={page.text}>{LINK_WORDS.welcome}</p>
      <div className={page.foot}>
        {fromQr && (
          <p className={styles.scanned}>
            <Icon icon={CheckIcon} />
            {LINK_WORDS.fromQr}
            <span className={styles.scannedCode}>{WORKING_CODE}</span>
          </p>
        )}
        <Button size="lg" block disabled={checking} onClick={onLink}>
          {checking ? LINK_WORDS.checking : LINK_WORDS.link}
        </Button>
      </div>
    </div>
  );
}
