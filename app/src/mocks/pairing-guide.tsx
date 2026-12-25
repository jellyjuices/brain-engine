import { useState } from "react";
import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { WORKING_CODE } from "./pairing-data.ts";
import { GUIDE_PICTURES } from "./pairing-guide-pictures.tsx";
import { PairingTitle } from "./pairing-title.tsx";
import { LINK_WORDS } from "./pairing-words.ts";
import page from "./pairing-page.module.css";
import styles from "./pairing-guide.module.css";

export function PairingGuide({ onStay }: { onStay: () => void }) {
  const [copied, setCopied] = useState(false);

  function onCopy() {
    setCopied(true);
    void navigator.clipboard?.writeText(WORKING_CODE).catch(() => setCopied(false));
  }

  return (
    <div className={page.step}>
      <PairingTitle>{LINK_WORDS.guideTitle}</PairingTitle>
      <p>{LINK_WORDS.guideBody}</p>
      <ol className={styles.steps}>
        {LINK_WORDS.guide.map(({ title, sub }, i) => {
          const Picture = GUIDE_PICTURES[i]!;
          return (
            <li key={title} className={styles.step}>
              <Picture />
              <div>
                <p className={styles.stepTitle}>
                  <span className={styles.number} aria-hidden="true">
                    {i + 1}
                  </span>
                  {title}
                </p>
                <p className={styles.sub}>{sub}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <div className={page.foot}>
        <Button size="lg" block icon={copied ? CheckIcon : CopyIcon} onClick={onCopy}>
          {copied ? LINK_WORDS.copiedCode : LINK_WORDS.copyCode}
        </Button>
        <Button variant="ghost" block onClick={onStay}>
          {LINK_WORDS.stayInSafari}
        </Button>
      </div>
    </div>
  );
}
