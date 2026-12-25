import { useId, useRef } from "react";
import { DevicesIcon, HouseIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { PairingCodeField } from "./pairing-code-field.tsx";
import { PairingFacts, type PairingFact } from "./pairing-facts.tsx";
import { PairingTitle } from "./pairing-title.tsx";
import { PairingWait } from "./pairing-wait.tsx";
import { LINK_WORDS } from "./pairing-words.ts";
import type { CodeState, PairingCode } from "./use-pairing-code.ts";
import page from "./pairing-page.module.css";
import styles from "./pairing-code-step.module.css";

const WHERE: PairingFact[] = [
  { icon: DevicesIcon, title: LINK_WORDS.whereDevice, sub: LINK_WORDS.whereDevicePath },
  { icon: HouseIcon, title: LINK_WORDS.whereServer, sub: LINK_WORDS.whereServerPath },
];

const PROBLEMS: Partial<Record<CodeState, { title: string; body: string; action: string }>> = {
  wrong: {
    title: LINK_WORDS.wrongTitle,
    body: LINK_WORDS.wrongBody,
    action: LINK_WORDS.wrongAction,
  },
  ended: {
    title: LINK_WORDS.endedTitle,
    body: LINK_WORDS.endedBody,
    action: LINK_WORDS.endedAction,
  },
  offline: {
    title: LINK_WORDS.offlineTitle,
    body: LINK_WORDS.offlineBody,
    action: LINK_WORDS.offlineAction,
  },
};

export function PairingCodeStep({ link }: { link: PairingCode }) {
  const input = useRef<HTMLInputElement>(null);
  const below = useId();
  const problem = PROBLEMS[link.state];

  function onAction() {
    if (link.state === "offline") return link.send(link.code);
    link.clear();
    input.current?.focus();
  }

  if (link.state === "tooMany") return <PairingWait onOver={link.clear} />;
  return (
    <div className={page.step}>
      <PairingTitle focus={false}>{LINK_WORDS.codeTitle}</PairingTitle>
      <PairingCodeField
        code={link.code}
        state={link.state}
        describedBy={below}
        inputRef={input}
        onType={link.type}
      />
      <div id={below} className={styles.below} aria-live="polite">
        {link.state === "checking" && <p className={styles.checking}>{LINK_WORDS.checking}</p>}
        {link.state === "typing" && <PairingFacts label={LINK_WORDS.whereTitle} facts={WHERE} />}
        {problem && (
          <>
            <h2 className={styles.problem}>{problem.title}</h2>
            <p className={styles.fix}>{problem.body}</p>
            <Button variant="outlined" onClick={onAction}>
              {problem.action}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
